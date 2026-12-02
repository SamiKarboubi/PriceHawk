"""Materiel.net scraper."""

from urllib.parse import quote, urljoin

from .base import collect, fetch_soup, image_url, make_item, node_text, parse_price

STORE = "Materiel"
BASE_URL = "https://www.materiel.net"
SEARCH_URL = BASE_URL + "/recherche/{query}/"


def _price(node):
    """Promotional price first, regular price otherwise."""
    tag = node.select_one(".o-product__price--promo") or node.select_one(".o-product__price")
    return parse_price(tag.get_text(" ", strip=True)) if tag else None


def _page_price(soup):
    promo = soup.select_one("#product_page_promotion")
    if promo:
        return parse_price(promo.get_text(" ", strip=True))
    return _price(soup)


def _meta(soup, prop):
    tag = soup.select_one(f'meta[property="{prop}"]')
    return tag.get("content", "") if tag else ""


def _parse_card(card):
    link = card.select_one("a[href]")
    return make_item(
        name=node_text(card.select_one(".c-product__title")),
        price=_price(card),
        image=image_url(card.select_one("img"), BASE_URL),
        url=urljoin(BASE_URL, link["href"]) if link else "",
    )


def parse_search_page(soup):
    cards = soup.select("li.c-products-list__item")
    if cards:
        return collect(cards, _parse_card)
    # A search matching a single product redirects straight to its page.
    canonical = soup.select_one('link[rel="canonical"]')
    url = canonical.get("href", "") if canonical else _meta(soup, "og:url")
    if "/produit/" not in url:
        return []
    item = make_item(
        name=node_text(soup.select_one("h1")) or _meta(soup, "og:title"),
        price=_page_price(soup),
        image=_meta(soup, "og:image"),
        url=url,
    )
    return [item] if item else []


def parse_home_page(soup, limit=10):
    """Extract the "Meilleures ventes" (best sellers) carousel of the home page."""
    for container in soup.select("div.container, section"):
        heading = container.find(["h2", "h3"])
        if heading and "meilleures ventes" in heading.get_text().lower():
            return collect(container.select("div.c-product-block"), _parse_card, limit)
    return []


def search(query):
    soup = fetch_soup(
        SEARCH_URL.format(query=quote(query)),
        is_ready=lambda s: s.select_one("li.c-products-list__item, #product_page_promotion, .o-product__price, h1")
        is not None,
    )
    return parse_search_page(soup) if soup else []


def best_sellers(limit=10):
    soup = fetch_soup(BASE_URL, is_ready=lambda s: s.select_one("div.c-product-block") is not None)
    return parse_home_page(soup, limit) if soup else []


def fetch_price(url):
    soup = fetch_soup(url)
    return _page_price(soup) if soup else None
