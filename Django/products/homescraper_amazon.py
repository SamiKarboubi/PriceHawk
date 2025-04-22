import requests
from bs4 import BeautifulSoup
from .models import Product
import random
from bs4 import BeautifulSoup
from django.utils.timezone import now
def hscrape_am():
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
            url = 'https://www.amazon.fr/gp/bestsellers/electronics?ref_=Oct_d_obs_S&pd_rd_w=W5hZ9&content-id=amzn1.sym.da7c6a23-4363-4450-bc1d-f959e37bb398&pf_rd_p=da7c6a23-4363-4450-bc1d-f959e37bb398&pf_rd_r=85AYTMMNDE10Z980NGNY&pd_rd_wg=kA7fC&pd_rd_r=12f98267-1416-4914-a07f-15c1fb84d5c2'
            response = requests.get(url, headers=custom_headers[random.randint(0,1)])
            soup = BeautifulSoup(response.text, 'html.parser')
            articles = soup.find_all('div',id='gridItemRoot')
            print(len(articles))
            for article in articles[:15]:
                if article:
                    titre_tag = article.find('div',class_='_cDEzb_p13n-sc-css-line-clamp-3_g3dy1')
                    prix_tag = article.find('span', class_="a-size-base")
                    if not prix_tag:
                        prix_tag = article.find('span',class_="p13n-sc-price")
                    img = article.find('img',class_="a-dynamic-image") 
                    url_tag = article.find('a',class_='a-link-normal')
                    url = 'https://www.amazon.fr' + url_tag['href'] if url_tag else "URL non trouvé"
                    titre = ' '.join(titre_tag.get_text(strip=True).split()[:15]) if titre_tag else "Titre non trouvé"
                    prix = float(prix_tag.get_text(strip=True).replace('$','').replace(',','.').replace('€','').replace('\xa0','')) if prix_tag else "Prix non trouvé"
                    img_c = img['src'] if img else "Image non trouvé"
                    if titre != "Titre non trouvé" and prix != "Prix non trouvé" and img_c != "Image non trouvé":
                        Product.objects.create(name = titre,price = prix,img = img_c,site = "Amazon",url = url,date=now().date(),home=True,search="Meilleurs ventes")


        
                    

            
    

