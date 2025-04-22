import requests
from bs4 import BeautifulSoup
from .models import Product
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
import random
from bs4 import BeautifulSoup
from django.utils.timezone import now
import time
def hscrape_l():
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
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
            driver = webdriver.Chrome(options=options)  
            driver.get('https://www.ldlc.com/promotions/?sort=16')
            time.sleep(1)  
            soup = BeautifulSoup(driver.page_source, "html.parser")
            driver.quit()
            
            
            articles = soup.find_all('li', class_='pdt-item')
            for article in articles[:15]:
                if article:
                    titre_tag = article.find('h3')
                    prix_tag = article.find('div',class_="new-price")
                    img = article.find('img') 
                    url_tag = article.find('a')
                    titre = ' '.join(titre_tag.get_text(strip=True)) if titre_tag else "Titre non trouvé"
                    prix = float("".join(prix_tag.find_all(string=True, recursive=False)).strip().replace('€','.').replace('\xa0','')) if prix_tag else "Prix non trouvé"
                    img_c = img['src'] if img else "Image non trouvé"
                    url = 'https://www.ldlc.com' + url_tag['href'] if url_tag else "URL non trouvé"
                    if titre != "Titre non trouvé" and prix != "Prix non trouvé" and img != "Image non trouvé":
                        Product.objects.create(name = titre,price = prix,img = img_c,site="LDLC",url= url,date=now().date(),home=True,search="Meilleurs ventes")
                       

        
                    

            
    

