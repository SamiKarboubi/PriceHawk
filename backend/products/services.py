"""Business logic that sits between the HTTP views and the store scrapers.

Scrapers only return plain dicts; this module runs them concurrently and is
the single place where scraped data is written to the database.
"""

import logging
from concurrent.futures import ThreadPoolExecutor, as_completed

from django.db import transaction
from django.utils.timezone import now

from .models import Favorite, Product
from .scrapers import SCRAPERS

logger = logging.getLogger(__name__)

BEST_SELLERS_TAG = "best-sellers"


def normalize_query(query):
    """Cache key of a search: "RTX 4070 Ti" and "rtx4070ti" hit the same rows."""
    return "".join((query or "").lower().split())


def site_key(site):
    """API key of a store, e.g. "Materiel" -> "materiel"."""
    return site.lower()


def _run_on_every_store(method, *args):
    """Call `method` on every store scraper in parallel.

    Returns {store_name: [product dicts]}; a failing store yields an empty list
    instead of breaking the whole request.
    """
    results = {}
    with ThreadPoolExecutor(max_workers=len(SCRAPERS)) as pool:
        futures = {pool.submit(getattr(module, method), *args): store for store, module in SCRAPERS.items()}
        for future in as_completed(futures):
            store = futures[future]
            try:
                results[store] = future.result()
            except Exception:
                logger.exception("%s.%s failed", store, method)
                results[store] = []
            logger.info("%s.%s returned %s products", store, method, len(results[store]))
    return results


def _save(results, **fields):
    rows = [
        Product(site=store, **item, **fields)
        for store, items in results.items()
        for item in items
    ]
    Product.objects.bulk_create(rows)
    return len(rows)


def scrape_search(query):
    """Scrape every store for `query` and store the offers. Returns the count saved."""
    return _save(_run_on_every_store("search", query), search=normalize_query(query))


def scrape_best_sellers():
    """Scrape the best sellers of every store. Returns the count saved."""
    return _save(_run_on_every_store("best_sellers"), search=BEST_SELLERS_TAG, home=True)


def search_products(query):
    """Today's offers for `query`, scraping the stores on the first request of the day."""
    key = normalize_query(query)
    today = now().date()
    offers = Product.objects.filter(search=key, date=today, home=False)
    if not offers.exists():
        scrape_search(query)
    return offers.order_by("id")


def best_seller_products():
    """Best sellers of the day, falling back to the most recent ones if scraping fails."""
    today = now().date()
    products = Product.objects.filter(home=True, date=today)
    if not products.exists():
        scrape_best_sellers()
    if not products.exists():
        latest = Product.objects.filter(home=True).order_by("-date").values_list("date", flat=True).first()
        if latest:
            products = Product.objects.filter(home=True, date=latest)
    return products.order_by("id")


def _check_price(favorite):
    """Fetch the live price of a favorite. Runs in a worker thread (no DB writes)."""
    module = SCRAPERS.get(favorite.product.site)
    if module is None or not favorite.product.url:
        return None
    return module.fetch_price(favorite.product.url)


def refresh_favorite_prices(user):
    """Re-scrape the price of every favorite of `user`.

    When a price changed, a new Product row is created (one more point in the
    price history) and the favorite is moved to it.
    Returns a summary: {"checked", "updated", "failed"}.
    """
    favorites = list(Favorite.objects.filter(user=user).select_related("product"))
    summary = {"checked": len(favorites), "updated": 0, "failed": 0}
    if not favorites:
        return summary

    with ThreadPoolExecutor(max_workers=4) as pool:
        prices = list(pool.map(_safe_check_price, favorites))

    with transaction.atomic():
        for favorite, price in zip(favorites, prices):
            old = favorite.product
            if price is None:
                summary["failed"] += 1
                continue
            if abs(price - old.price) < 0.01:
                continue
            favorite.product = Product.objects.create(
                name=old.name, price=price, img=old.img, site=old.site, url=old.url, search=old.search
            )
            favorite.save(update_fields=["product"])
            summary["updated"] += 1
    return summary


def _safe_check_price(favorite):
    try:
        return _check_price(favorite)
    except Exception:
        logger.exception("Price check failed for product %s", favorite.product_id)
        return None


def price_history(product):
    """One (date, price) point per day for the given product, oldest first."""
    points = {}
    rows = (
        Product.objects.filter(name=product.name, site=product.site)
        .order_by("date", "id")
        .values_list("date", "price")
    )
    for date, price in rows:
        points[date] = price  # Keep the last price seen on a given day.
    return [{"date": date, "price": price} for date, price in points.items()]


def previous_price(product):
    """Price of the scrape preceding `product`, or None if it is the first one."""
    return (
        Product.objects.filter(name=product.name, site=product.site, id__lt=product.id)
        .order_by("-id")
        .values_list("price", flat=True)
        .first()
    )
