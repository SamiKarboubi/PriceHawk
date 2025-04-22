import requests
from bs4 import BeautifulSoup
from .models import Product
import random
from bs4 import BeautifulSoup
from django.utils.timezone import now
def hscrape_a():
    headers_response = requests.get(
        url='https://headers.scrapeops.io/v1/browser-headers',
        params={
            'api_key': '6f4e2b24-8192-426c-b1b0-f88d6a17a590',
            'num_results': '2'
        }
    )


    custom_headers = headers_response.json().get('result', [])
    articles = []

    if custom_headers:
        while len(articles) == 0:
            url = 'https://www.alternate.fr/listing.xhtml?aks=0:highlight&listingTitle=Highlights'
            response = requests.get(url, headers=custom_headers[random.randint(0,1)],timeout=10,verify=False)
            soup = BeautifulSoup(response.text, 'html.parser')
            articles = soup.find_all('a', class_='card')
            for article in articles[:10]:
                if article:
                    titre_tag = article.find('div',class_="product-name")
                    prix_tag = article.find('span',class_="price")
                    url = article['href']
                    prix = float(prix_tag.get_text(strip=True).replace('€','').split(',')[0].replace('.','').strip()) if prix_tag else "Prix non trouvé"
                    img = article.find('img',class_='productPicture') 
                    titre = ' '.join(titre_tag.get_text(strip=True)) if titre_tag else "Titre non trouvé"
                    img_c = "https://www.alternate.fr"+img['src'] if img else "Image non trouvé"
                    if titre != "Titre non trouvé" and prix != "Prix non trouvé" and img != "Image non trouvé":
                        Product.objects.create(name = titre,price = prix,img = img_c,site = "Alternate",url=url,date=now().date(),home=True,search="Meilleurs ventes")


        
                        
                    

            
    

