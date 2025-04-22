from django.db import models
from django.contrib.auth.models import User




class Product(models.Model):
    name = models.CharField(max_length=150)
    price = models.FloatField()
    img = models.URLField()
    search = models.CharField(max_length=150)
    site = models.CharField(max_length=20)
    url = models.URLField(blank=True)
    date = models.DateField(auto_now_add=True)
    home = models.BooleanField(default=False)


class Favori(models.Model):
    user = models.ForeignKey(User,on_delete=models.CASCADE)
    product = models.ForeignKey(Product,on_delete=models.CASCADE)
    date_add = models.DateTimeField(auto_now_add=True)
    
