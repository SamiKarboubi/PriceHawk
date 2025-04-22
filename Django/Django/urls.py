"""
URL configuration for Django project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path
from products.views import *

from django.contrib.auth import views as auth_views
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/search',search_product),
    path('api/home/',home,name='home'),
    path('api/register/', register_api, name='register_api'),
    path('api/favoris/',favoris,name='favoris'),
    path('add_favori/',add_favori,name='add_favori'),
    path('api/verify_price',verify_price,name='verify'),
    path('api/ai/',ai_view,name='ai_assistant'),
    path('api/ai2/',ai_view2,name='ai_assistant2'),
    path('api/check_auth/', check_authentication, name='check_auth'),
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/supp_favori/',supp_favori,name='supp_favori'),
]
