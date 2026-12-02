"""Alternate.fr scraper."""

from urllib.parse import quote_plus, urljoin

from .base import collect, fetch_soup, image_url, make_item, node_text, parse_price

STORE = "Alternate"
BASE_URL = "https://www.alternate.fr"
SEARCH_URL = BASE_URL + "/listing.xhtml?q={query}"
BEST_SELLERS_URL = BASE_URL + "/listing.xhtml?aks=0:highlight&listingTitle=Highlights"


def _parse_card(card):
    price = card.select_one("span.price")
    return make_item(
        name=node_text(card.select_one("div.product-name")),
        price=parse_price(price.get_text()) if price else None,
        image=image_url(card.select_one("img.productPicture") or card.select_one("img"), BASE_URL),
        url=urljoin(BASE_URL, card.get("href", "")),
    )


def parse_listing_page(soup, limit=None):
    return collect(soup.select("a.card"), _parse_card, limit)


def _has_cards(soup):
    return soup.select_one("a.card") is not None


def search(query):
    soup = fetch_soup(SEARCH_URL.format(query=quote_plus(query)), is_ready=_has_cards)
    return parse_listing_page(soup) if soup else []


def best_sellers(limit=10):
    soup = fetch_soup(BEST_SELLERS_URL, is_ready=_has_cards)
    return parse_listing_page(soup, limit) if soup else []


def fetch_price(url):
    soup = fetch_soup(url)
    price = soup.select_one("span.price") if soup else None
    return parse_price(price.get_text()) if price else None
