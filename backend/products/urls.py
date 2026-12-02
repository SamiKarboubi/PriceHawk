from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import views

urlpatterns = [
    # Authentication
    path("auth/register/", views.register, name="register"),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/me/", views.me, name="me"),
    path("auth/password-reset/", views.password_reset_request, name="password_reset"),
    path("auth/password-reset/confirm/", views.password_reset_confirm, name="password_reset_confirm"),
    # Products
    path("products/search/", views.search, name="search"),
    path("products/best-sellers/", views.best_sellers, name="best_sellers"),
    path("products/<int:product_id>/history/", views.price_history, name="price_history"),
    # Favorites
    path("favorites/", views.favorites, name="favorites"),
    path("favorites/refresh-prices/", views.refresh_favorite_prices, name="refresh_favorite_prices"),
    path("favorites/<int:product_id>/", views.favorite_detail, name="favorite_detail"),
    # AI assistant
    path("ai/recommend/", views.ai_recommend, name="ai_recommend"),
    path("ai/describe/", views.ai_describe, name="ai_describe"),
    # Admin
    path("admin/stats/", views.admin_stats, name="admin_stats"),
]
