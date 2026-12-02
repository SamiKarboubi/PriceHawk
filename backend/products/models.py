from django.conf import settings
from django.db import models


class Product(models.Model):
    """A product offer scraped from a store on a given day.

    The same product is stored once per scrape, which is what powers the
    price history: every row with the same name and site is one data point.
    """

    name = models.CharField(max_length=150)
    price = models.FloatField()
    img = models.URLField(max_length=1000)
    search = models.CharField(max_length=150, help_text="Normalized query that produced this offer.")
    site = models.CharField(max_length=20)
    url = models.URLField(max_length=1000, blank=True)
    date = models.DateField(auto_now_add=True)
    home = models.BooleanField(default=False, help_text="Scraped for the best sellers section.")

    class Meta:
        indexes = [
            models.Index(fields=["search", "date"], name="product_search_date_idx"),
            models.Index(fields=["name", "site"], name="product_name_site_idx"),
        ]

    def __str__(self):
        return f"[{self.site}] {self.name} - {self.price} EUR"


class Favorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="favorites")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} -> {self.product.name}"
