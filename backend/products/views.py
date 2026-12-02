from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.utils.timezone import now
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken

from . import services
from .ai_assistant import AIUnavailableError, describe_product, recommend_products
from .models import Favorite, Product
from .scrapers import SCRAPERS
from .serializers import (
    FavoriteSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    ProductSerializer,
    RegisterSerializer,
)

User = get_user_model()

PAGE_SIZE = 20
SITE_KEYS = [services.site_key(store) for store in SCRAPERS]
AI_UNAVAILABLE = {"detail": "The AI assistant is unavailable. Make sure Ollama is running."}


def _tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


def _group_by_site(products):
    grouped = {key: [] for key in SITE_KEYS}
    for product in products:
        grouped.setdefault(services.site_key(product["site"]), []).append(product)
    return grouped


# --------------------------------------------------------------------------- #
# Authentication
# --------------------------------------------------------------------------- #

@api_view(["POST"])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    user = serializer.save()
    return Response(_tokens_for(user), status=status.HTTP_201_CREATED)


@api_view(["GET"])
def me(request):
    user = request.user
    return Response({
        "authenticated": user.is_authenticated,
        "username": user.username if user.is_authenticated else None,
        "email": user.email if user.is_authenticated else None,
        "is_superuser": user.is_superuser,
    })


@api_view(["POST"])
@throttle_classes([AnonRateThrottle])
def password_reset_request(request):
    """Email a one-time reset link. Always answers 200 to avoid leaking accounts."""
    serializer = PasswordResetRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = User.objects.filter(email__iexact=serializer.validated_data["email"], is_active=True).first()
    if user is not None:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        link = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"
        send_mail(
            subject="Reset your PriceHawk password",
            message=(
                f"Hi {user.username},\n\n"
                f"Use the link below to choose a new password:\n{link}\n\n"
                "If you did not ask for this, you can ignore this email."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )
    return Response({"detail": "If an account exists for this email, a reset link has been sent."})


@api_view(["POST"])
def password_reset_confirm(request):
    serializer = PasswordResetConfirmSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(data["uid"])))
    except (User.DoesNotExist, ValueError, TypeError, OverflowError):
        user = None
    if user is None or not default_token_generator.check_token(user, data["token"]):
        return Response({"detail": "This reset link is invalid or has expired."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        validate_password(data["new_password"], user=user)
    except ValidationError as exc:
        return Response({"new_password": exc.messages}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(data["new_password"])
    user.save(update_fields=["password"])
    return Response({"detail": "Your password has been updated."})


# --------------------------------------------------------------------------- #
# Products
# --------------------------------------------------------------------------- #

@api_view(["GET"])
def search(request):
    """Offers of every store for `?q=`, grouped by store and paginated per store."""
    query = (request.query_params.get("q") or "").strip()
    if not query:
        return Response({"detail": "The `q` parameter is required."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        page = max(int(request.query_params.get("page", 1)), 1)
    except ValueError:
        page = 1

    offers = services.search_products(query)
    start, end = (page - 1) * PAGE_SIZE, page * PAGE_SIZE

    results = {}
    has_next = False
    for store in SCRAPERS:
        store_offers = offers.filter(site=store)
        results[services.site_key(store)] = ProductSerializer(store_offers[start:end], many=True).data
        has_next = has_next or store_offers.count() > end

    return Response({"query": query, "page": page, "has_next": has_next, "results": results})


@api_view(["GET"])
def best_sellers(request):
    products = ProductSerializer(services.best_seller_products(), many=True).data
    grouped = _group_by_site(products)
    return Response({site: items[:10] for site, items in grouped.items()})


@api_view(["GET"])
def price_history(request, product_id):
    product = get_object_or_404(Product, pk=product_id)
    return Response({
        "product": ProductSerializer(product).data,
        "history": services.price_history(product),
    })


# --------------------------------------------------------------------------- #
# Favorites
# --------------------------------------------------------------------------- #

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def favorites(request):
    if request.method == "GET":
        queryset = Favorite.objects.filter(user=request.user).select_related("product")
        return Response(FavoriteSerializer(queryset, many=True).data)

    product = get_object_or_404(Product, pk=request.data.get("product_id"))
    favorite, created = Favorite.objects.get_or_create(user=request.user, product=product)
    if not created:
        return Response({"detail": "This product is already in your favorites."}, status=status.HTTP_409_CONFLICT)
    return Response(FavoriteSerializer(favorite).data, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def favorite_detail(request, product_id):
    deleted, _ = Favorite.objects.filter(user=request.user, product_id=product_id).delete()
    if not deleted:
        return Response({"detail": "This product is not in your favorites."}, status=status.HTTP_404_NOT_FOUND)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def refresh_favorite_prices(request):
    return Response(services.refresh_favorite_prices(request.user))


# --------------------------------------------------------------------------- #
# AI assistant
# --------------------------------------------------------------------------- #

@api_view(["POST"])
def ai_recommend(request):
    prompt = (request.data.get("prompt") or "").strip()
    if not prompt:
        return Response({"detail": "The `prompt` field is required."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        return Response({"response": recommend_products(prompt[:1000])})
    except AIUnavailableError:
        return Response(AI_UNAVAILABLE, status=status.HTTP_503_SERVICE_UNAVAILABLE)


@api_view(["POST"])
def ai_describe(request):
    product = (request.data.get("product") or "").strip()
    if not product:
        return Response({"detail": "The `product` field is required."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        return Response({"response": describe_product(product[:200])})
    except AIUnavailableError:
        return Response(AI_UNAVAILABLE, status=status.HTTP_503_SERVICE_UNAVAILABLE)


# --------------------------------------------------------------------------- #
# Admin dashboard
# --------------------------------------------------------------------------- #

@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_stats(request):
    today = now().date()
    top_favorites = (
        Favorite.objects.values("product__name", "product__site")
        .annotate(count=Count("id"))
        .order_by("-count")[:5]
    )
    return Response({
        "total_products": Product.objects.count(),
        "today_products": Product.objects.filter(date=today).count(),
        "users": User.objects.count(),
        "favorites": Favorite.objects.count(),
        "top_favorites": [
            {"name": row["product__name"], "site": row["product__site"], "count": row["count"]}
            for row in top_favorites
        ],
        "per_site": {
            services.site_key(store): {
                "products": Product.objects.filter(site=store).count(),
                "favorites": Favorite.objects.filter(product__site=store).count(),
            }
            for store in SCRAPERS
        },
    })
