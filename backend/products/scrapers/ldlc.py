"""LDLC scraper.

The deals page is partly rendered with JavaScript, so it falls back to a
headless browser when the plain HTML does not contain any product.
"""

import copy
from urllib.parse import quote, urljoin

from .base import collect, fetch_soup, image_url, make_item, node_text, parse_price, render_with_browser

STORE = "LDLC"
BASE_URL = "https://www.ldlc.com"
SEARCH_URL = BASE_URL + "/recherche/{query}/"
BEST_SELLERS_URL = BASE_URL + "/promotions/?sort=16"


def _price(node):
    """Current price of a card, ignoring the struck-through former price."""
    tag = node.select_one("div.new-price") or node.select_one("div.price")
    if tag is None:
        return None
    tag = copy.copy(tag)
    for old in tag.select(".old-price, del, s"):
        old.decompose()
    return parse_price(tag.get_text(" ", strip=True))


def _parse_card(card):
    link = card.select_one("h3 a, a[href]")
    return make_item(
        name=node_text(card.select_one("h3")),
        price=_price(card),
        image=image_url(card.select_one("img"), BASE_URL),
        url=urljoin(BASE_URL, link["href"]) if link else "",
    )


def parse_listing_page(soup, limit=None):
    return collect(soup.select("li.pdt-item"), _parse_card, limit)


def _has_prices(soup):
    """Some listings ship empty price blocks that JavaScript fills in later."""
    return any(price.get_text(strip=True) for price in soup.select("li.pdt-item div.price"))


def _is_ready(soup):
    """A listing with prices, or an explicit "no result" page (no retry needed)."""
    return _has_prices(soup) or soup.select_one(".no-result") is not None


def search(query):
    url = SEARCH_URL.format(query=quote(query))
    soup = fetch_soup(url, attempts=2, is_ready=_is_ready) or render_with_browser(url)
    return parse_listing_page(soup) if soup else []


def best_sellers(limit=10):
    soup = fetch_soup(BEST_SELLERS_URL, attempts=1, is_ready=_has_prices) or render_with_browser(BEST_SELLERS_URL)
    return parse_listing_page(soup, limit) if soup else []


def fetch_price(url):
    soup = fetch_soup(url)
    if soup is None:
        return None
    block = soup.select_one(".product-info .price, aside .price") or soup
    return _price(block)
