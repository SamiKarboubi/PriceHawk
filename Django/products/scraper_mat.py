import requests
from bs4 import BeautifulSoup
from .models import Product,Favori
import random
from bs4 import BeautifulSoup
from django.utils.timezone import now
import time
custom_headers =  [
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1",
            "Cache-Control": "max-age=0"
        },
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "fr,fr-FR;q=0.8,en-US;q=0.5,en;q=0.3",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Pragma": "no-cache",
            "Cache-Control": "no-cache"
        },
        {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Safari/605.1.15",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "fr-FR,fr;q=0.9",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1"
        },
        {
            "User-Agent": "Mozilla/5.0 (Linux; Android 12; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1"
        },
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Cache-Control": "max-age=0",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none"
        }
    ]
def scrape_m(search_user):

    
    articles = []
    i = 0
    if custom_headers:
        while len(articles) == 0 and i < 8:
            
            url = f"https://www.materiel.net/recherche/{search_user}"
            
            response = requests.get(url, headers=custom_headers[random.randint(0,4)],verify=False)
            soup = BeautifulSoup(response.text, 'html.parser')
            articles = soup.find_all('li', class_='c-products-list__item')
            i = i+1
            for article in articles:
                if article:
                    titre_tag = article.find('h2',class_='c-product__title')
                    prix_tag = article.findAll('span', class_="o-product__price")
                    if len(prix_tag) == 2:
                        prix_tag = article.find('span',class_='o-product__price price o-product__price--promo')
                    elif len(prix_tag) == 1:
                        prix_tag = article.find('span',class_='o-product__price')
                    img = article.find('img')
                    
                    url_tag = article.find('a')
                    url =  url_tag['href'] if url_tag else "URL non trouvé"
                    titre = ' '.join(titre_tag.get_text(strip=True)) if titre_tag else "Titre non trouvé"
                    prix = float(prix_tag.get_text(strip=True).replace('€','.').replace('\xa0','')) if prix_tag else "Prix non trouvé"
                    img_c = img['src'] if img else "Image non trouvé"
                    if titre != "Titre non trouvé" and prix != "Prix non trouvé" and img != "Image non trouvé":
                        Product.objects.create(name = titre,price = prix,img = img_c,site = "Materiel",url=url,search = search_user.strip().lower().replace(" ",""))
                        
                        
                    

def verify_m(old_product,user):
    response = requests.get(old_product.url, headers=custom_headers[random.randint(0,4)],verify=False)
    soup = BeautifulSoup(response.text, 'html.parser')
    prix_tag = soup.find('span',id='product_page_promotion')
    if not prix_tag:
        prix_tag = soup.find('span',class_='o-product__price')
    prix = float(prix_tag.get_text(strip=True).replace('€','.').replace('\xa0','')) if prix_tag else "Prix non trouvé"
    if prix != "Prix non trouvé":
        if prix != old_product.price:
            new_product = Product.objects.create(name = old_product.name,price = prix,img = old_product.img,site = "Materiel",url = old_product.url,search = old_product.search)
            Favori.objects.create(user=user,product=new_product)
        else:
            print("Pas de changement de prix")
          

