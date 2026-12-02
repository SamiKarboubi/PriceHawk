"""Shared building blocks for every store scraper.

Each store module only has to describe *where* the data lives in the page
(CSS selectors); fetching, retrying, header rotation and price parsing are
handled here so the behaviour stays consistent across stores.
"""

import logging
import os
import random
import re
import time
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

REQUEST_TIMEOUT = 15  # seconds
MAX_NAME_LENGTH = 150  # matches Product.name max_length

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 "
    "(KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
]


def build_headers():
    """Return browser-like headers with a randomly picked User-Agent."""
    return {
        "User-Agent": random.choice(USER_AGENTS),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,"
        "image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7",
        # Brotli ("br") is deliberately not advertised: `requests` cannot
        # decode it without an extra package, which used to yield garbage HTML.
        "Accept-Encoding": "gzip, deflate",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Cache-Control": "no-cache",
    }


def fetch_soup(url, *, attempts=3, is_ready=None):
    """Download `url` and return it parsed, or None if every attempt failed.

    `is_ready` is an optional predicate run on the parsed page: when it returns
    False (for instance an anti-bot page without any product), the request is
    retried with a different User-Agent.
    """
    for attempt in range(1, attempts + 1):
        try:
            response = requests.get(url, headers=build_headers(), timeout=REQUEST_TIMEOUT)
        except requests.RequestException as exc:
            logger.warning("Request to %s failed (attempt %s): %s", url, attempt, exc)
        else:
            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "html.parser")
                if is_ready is None or is_ready(soup):
                    return soup
                logger.info("Page %s not ready (attempt %s), retrying", url, attempt)
            else:
                logger.warning("%s answered HTTP %s (attempt %s)", url, response.status_code, attempt)

        if attempt < attempts:
            time.sleep(random.uniform(0.5, 1.5))
    return None


def render_with_browser(url, wait_seconds=2):
    """Render `url` in headless Chrome and return it parsed.

    Used as a fallback for pages protected by bot challenges or rendered with
    JavaScript. Returns None when Selenium or Chrome is not available.
    `CHROME_BIN` and `CHROMEDRIVER_PATH` can point to custom binaries (Docker).
    """
    try:
        from selenium import webdriver
        from selenium.webdriver.chrome.options import Options
        from selenium.webdriver.chrome.service import Service
    except ImportError:
        return None

    options = Options()
    for argument in ("--headless=new", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage", "--lang=fr-FR"):
        options.add_argument(argument)
    options.add_argument(f"--user-agent={USER_AGENTS[0]}")
    if os.getenv("CHROME_BIN"):
        options.binary_location = os.environ["CHROME_BIN"]
    service = Service(os.environ["CHROMEDRIVER_PATH"]) if os.getenv("CHROMEDRIVER_PATH") else None

    driver = None
    try:
        driver = webdriver.Chrome(options=options, service=service)
        driver.set_page_load_timeout(30)
        driver.get(url)
        time.sleep(wait_seconds)  # Let client-side rendering finish.
        return BeautifulSoup(driver.page_source, "html.parser")
    except Exception as exc:
        logger.warning("Browser rendering of %s failed: %s", url, exc)
        return None
    finally:
        if driver is not None:
            driver.quit()


def clean_text(value, max_length=MAX_NAME_LENGTH):
    """Collapse whitespace and truncate a product title."""
    if not value:
        return ""
    text = " ".join(value.split())
    return text[:max_length].rstrip()


def node_text(node):
    """Readable text of a BeautifulSoup node, or an empty string."""
    return clean_text(node.get_text(" ", strip=True), max_length=10_000) if node else ""


# A price token: digits with optional thousands separators, optionally
# followed by a decimal part written either "1 299,99" or LDLC-style "1 299€99".
_PRICE_TOKEN = re.compile(r"\d[\d\s  .,]*(?:€\s*\d{1,2}(?!\d))?")


def parse_price(raw):
    """Turn a human formatted price into a float.

    Handles the formats found on the supported stores, e.g.
    "1 299,99 €", "1.299,99€", "1299€95", "$1,299.99" or "299,-".
    Returns None when no price can be extracted.
    """
    if not raw:
        return None
    match = _PRICE_TOKEN.search(raw)
    if not match:
        return None
    token = re.sub(r"[\s  ]", "", match.group(0))

    # "1299€95": the euro sign acts as the decimal separator.
    euro_decimal = re.fullmatch(r"([\d.,]+)€(\d{1,2})", token)
    if euro_decimal:
        integer = re.sub(r"[.,]", "", euro_decimal.group(1))
        return float(f"{integer}.{euro_decimal.group(2)}")

    token = token.replace("€", "").rstrip(".,")
    # The last separator followed by exactly one or two digits is the decimal one.
    decimal = re.fullmatch(r"(.*?)[.,](\d{1,2})", token)
    if decimal:
        integer = re.sub(r"[.,]", "", decimal.group(1)) or "0"
        return float(f"{integer}.{decimal.group(2)}")

    integer = re.sub(r"[.,]", "", token)
    return float(integer) if integer.isdigit() else None


def image_url(img, base_url):
    """Best image URL of an <img> tag, handling lazy-loading attributes."""
    if img is None:
        return ""
    for attribute in ("data-src", "data-lazy", "data-original", "src"):
        value = img.get(attribute)
        if value and not value.startswith("data:"):
            return urljoin(base_url, value)
    srcset = img.get("srcset") or img.get("data-srcset")
    if srcset:
        return urljoin(base_url, srcset.split(",")[0].split()[0])
    return ""


def make_item(name, price, image, url):
    """Validate scraped fields and return a product dict, or None if incomplete."""
    name = clean_text(name)
    if not (name and price and image and url):
        return None
    return {"name": name, "price": price, "img": image, "url": url}


def collect(nodes, parse_node, limit=None):
    """Apply `parse_node` to every node, skipping broken and duplicate entries."""
    items = []
    seen_urls = set()
    for node in nodes:
        try:
            item = parse_node(node)
        except Exception:  # A single malformed card must not stop the scrape.
            logger.debug("Skipping unparsable product card", exc_info=True)
            continue
        if item and item["url"] not in seen_urls:
            seen_urls.add(item["url"])
            items.append(item)
        if limit and len(items) >= limit:
            break
    return items
