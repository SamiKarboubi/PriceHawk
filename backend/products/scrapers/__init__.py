"""Store scrapers.

Every store module exposes the same small interface:

    STORE                -> name stored in Product.site
    search(query)        -> list of product dicts for a search query
    best_sellers(limit)  -> list of product dicts for the home page
    fetch_price(url)     -> current price of a single product page, or None

A product dict has the keys: name, price, img, url.
"""

from . import alternate, amazon, ldlc, materiel

SCRAPERS = {module.STORE: module for module in (amazon, alternate, ldlc, materiel)}

__all__ = ["SCRAPERS"]
