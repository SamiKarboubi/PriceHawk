from django.shortcuts import render,redirect
from .scraper_amazon import scrape_am,verify_am
from .scraper_alternate import scrape_a,verify_a
from .scraper_mat import scrape_m,verify_m
from .models import Product,Favori
from django.utils.timezone import now
from .homescraper_alternate import hscrape_a
from .homescraper_amazon import hscrape_am
from .homescraper_ldlc import hscrape_l
from .scraper_ldlc import scrape_l,verify_l
from .homescraper_mat import hscrape_m
from django.contrib.auth.forms import UserCreationForm
from .ai_assistant import ai_assistant,ai_assistant2
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .serializers import *
from django.http import JsonResponse
from django.contrib.auth import authenticate, login,logout
from django.views.decorators.csrf import csrf_exempt
import json
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken       
from rest_framework import status



@csrf_exempt
@api_view(['POST'])
def search_product(request):
    data = json.loads(request.body)
    search_user = data.get("query")
    products = Product.objects.filter(search = search_user.strip().lower().replace(" ",""),date=now().date())
    if not products :
        scrape_am(search_user)
        scrape_a(search_user)
        scrape_m(search_user)
        scrape_l(search_user)
    products_amazon = Product.objects.filter(search=search_user.strip().lower().replace(" ",""),site="Amazon",date=now().date())
    products_alternate = Product.objects.filter(search=search_user.strip().lower().replace(" ",""),site="Alternate",date=now().date())
    products_mat = Product.objects.filter(search=search_user.strip().lower().replace(" ",""),site="Materiel",date=now().date())
    products_ldlc = Product.objects.filter(search=search_user.strip().lower().replace(" ",""),site="LDLC",date=now().date())
    
    



    return Response({'amazon': ProductSerializer(products_amazon,many=True).data,'alternate': ProductSerializer(products_alternate,many=True).data,'materiel': ProductSerializer(products_mat,many=True).data, 'ldlc':ProductSerializer(products_ldlc,many=True).data})

@api_view(['GET'])
def home(request):
    products = Product.objects.filter(date=now().date(),home=True)
    
    if not products:
        hscrape_am()
        hscrape_a()
        hscrape_l()
        hscrape_m()
    products_amazon = Product.objects.filter(date=now().date(),site="Amazon",home=True)
    products_alternate = Product.objects.filter(date=now().date(),site="Alternate",home=True)
    products_ldlc = Product.objects.filter(date=now().date(),site="LDLC",home=True)
    products_mat = Product.objects.filter(date=now().date(),site="Materiel",home=True)
    
    return Response({
        "amazon" : ProductSerializer(products_amazon,many=True).data,
        "alternate" : ProductSerializer(products_alternate,many=True).data,
        "ldlc" : ProductSerializer(products_ldlc,many=True).data,
        "materiel" : ProductSerializer(products_mat,many=True).data,

    })


@csrf_exempt
@api_view(['POST'])
def ai_view(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        user_input = data.get('user_input','')
        ai_response = ai_assistant(user_input)
        return JsonResponse({"response" : ai_response})

        


@api_view(['POST'])
def register_api(request):
    username = request.data.get('username')
    password = request.data.get('password')
    if User.objects.filter(username=username).exists():
        return Response({'detail': 'Username already exists.'}, status=status.HTTP_400_BAD_REQUEST)
    user = User.objects.create_user(username=username, password=password)
    user.save()

   
    refresh = RefreshToken.for_user(user)
    access_token = str(refresh.access_token)

    return Response({'access': access_token, 'refresh': str(refresh)})



    
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def supp_favori(request):
    user = request.user
    produit_id = request.data.get('produit_id')
    if not Favori.objects.filter(user=user, product_id=produit_id).exists():
        return Response({"message": "Produit pas dans les favoris."}, status=404)
    
    favori = Favori.objects.get(user=user, product_id=produit_id)
    favori.delete()
   

    return Response({"message": "Produit supprimé des favoris."}, status=200)




@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_favori(request):
    user = request.user
    produit_id = request.data.get('produit_id')
    if Favori.objects.filter(user=user, product_id=produit_id).exists():
        return Response({"message": "Produit déjà dans les favoris."}, status=400)
    favori = Favori(user=user, product_id=produit_id)
    favori.save()

    return Response({"message": "Produit ajouté aux favoris."}, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def favoris(request):
    favoris = Favori.objects.filter(user=request.user)
    return Response({"favoris" : FavoriSerializer(favoris,many=True).data})



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def verify_price(request):
    favoris = Favori.objects.filter(user=request.user)
    for favori in favoris:
        old_product = favori.product
        if old_product.url.startswith("https://www.amazon"):
            verify_am(old_product,request.user)
        elif old_product.url.startswith("https://www.materiel"):
            verify_m(old_product,request.user)
        elif old_product.url.startswith("https://www.ldlc"):
            verify_l(old_product,request.user)
        elif old_product.url.startswith("https://www.alternate"):
            verify_a(old_product,request.user)

    return Response({"success": True, "message": "Les prix ont été mis à jour."})



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_authentication(request):
    return Response({
        "authenticated": True,
        "username": request.user.username
    })
    
    
    
    
    
@csrf_exempt
@api_view(['POST'])
def ai_view2(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        search = data.get('search','')
        ai_response = ai_assistant2(search)
        return JsonResponse({"response" : ai_response})



    
