"""Amazon France scraper.

Amazon frequently answers plain HTTP clients with a bot challenge, so every
page falls back to a headless browser when the first requests fail.
"""

import re
from urllib.parse import quote_plus, unquote, urljoin

from .base import collect, fetch_soup, image_url, make_item, node_text, parse_price, render_with_browser

STORE = "Amazon"
BASE_URL = "https://www.amazon.fr"
SEARCH_URL = BASE_URL + "/s?k={query}"
BEST_SELLERS_URL = BASE_URL + "/gp/bestsellers/electronics"

_ASIN = re.compile(r"/(?:dp|gp/product)/([A-Z0-9]{10})")
_SEARCH_RESULT = 'div[data-component-type="s-search-result"]'


def canonical_url(href):
    """Reduce Amazon's long tracking URLs (sponsored ones included) to /dp/<ASIN>."""
    url = urljoin(BASE_URL, href)
    match = _ASIN.search(unquote(url))
    return f"{BASE_URL}/dp/{match.group(1)}" if match else url.split("?")[0]


def _price(node):
    """Amazon renders prices either in a hidden `a-offscreen` span or split in parts."""
    offscreen = node.select_one(".a-price:not(.a-text-price) .a-offscreen")
    if offscreen and offscreen.get_text(strip=True):
        return parse_price(offscreen.get_text())
    whole = node.select_one(".a-price-whole")
    if whole:
        fraction = node.select_one(".a-price-fraction")
        return parse_price(f"{whole.get_text(strip=True)}{fraction.get_text(strip=True) if fraction else ''}")
    legacy = node.select_one('[class*="p13n-sc-price"]')
    return parse_price(legacy.get_text()) if legacy else None


def _parse_search_result(card):
    link = card.select_one("h2 a, a.s-no-outline, a.a-link-normal[href]")
    image = card.select_one("img.s-image")
    return make_item(
        name=node_text(card.select_one("h2")) or (image.get("alt") if image else ""),
        price=_price(card),
        image=image_url(image, BASE_URL),
        url=canonical_url(link["href"]) if link else "",
    )


def _parse_best_seller(card):
    image = card.select_one("img")
    title = card.select_one('[class*="line-clamp"]')
    link = card.select_one("a.a-link-normal[href]")
    return make_item(
        name=node_text(title) or (image.get("alt") if image else ""),
        price=_price(card),
        image=image_url(image, BASE_URL),
        url=canonical_url(link["href"]) if link else "",
    )


def parse_search_page(soup):
    return collect(soup.select(_SEARCH_RESULT), _parse_search_result)


def parse_best_sellers_page(soup, limit=10):
    cards = soup.select("#gridItemRoot") or soup.select(".zg-grid-general-faceout")
    return collect(cards, _parse_best_seller, limit)


def _load(url, ready_selector):
    is_ready = lambda soup: soup.select_one(ready_selector) is not None  # noqa: E731
    soup = fetch_soup(url, attempts=2, is_ready=is_ready)
    if soup is None:
        soup = render_with_browser(url)
    return soup


def search(query):
    soup = _load(SEARCH_URL.format(query=quote_plus(query)), _SEARCH_RESULT)
    return parse_search_page(soup) if soup else []


def best_sellers(limit=10):
    soup = _load(BEST_SELLERS_URL, "#gridItemRoot, .zg-grid-general-faceout")
    return parse_best_sellers_page(soup, limit) if soup else []


def fetch_price(url):
    soup = _load(url, "#corePrice_feature_div, #corePriceDisplay_desktop_feature_div")
    if soup is None:
        return None
    block = soup.select_one("#corePrice_feature_div, #corePriceDisplay_desktop_feature_div, #apex_desktop")
    return _price(block or soup)
