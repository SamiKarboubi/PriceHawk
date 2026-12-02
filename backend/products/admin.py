from django.contrib import admin

from .models import Favorite, Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "site", "price", "date", "home")
    list_filter = ("site", "home", "date")
    search_fields = ("name", "search")
    date_hierarchy = "date"


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("user", "product", "created_at")
    list_select_related = ("user", "product")
    search_fields = ("user__username", "product__name")
