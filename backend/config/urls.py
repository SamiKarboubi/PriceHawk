"""Root URL configuration: Django admin plus the REST API under /api/."""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("products.urls")),
]
