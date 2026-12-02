from unittest import mock

from bs4 import BeautifulSoup
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import SimpleTestCase, TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .ai_assistant import AIUnavailableError
from .models import Favorite, Product
from .scrapers import alternate, amazon, ldlc, materiel
from .scrapers.base import clean_text, parse_price
from .services import normalize_query, refresh_favorite_prices

User = get_user_model()


class ParsePriceTests(SimpleTestCase):
    def test_supported_formats(self):
        cases = {
            "1 299,99 €": 1299.99,
            "1.299,99€": 1299.99,
            "1 299,99 €": 1299.99,
            "1299€95": 1299.95,
            "249€ 95": 249.95,
            "$1,299.99": 1299.99,
            "299,-": 299.0,
            "1.299": 1299.0,
            "12,5 €": 12.5,
            "From 89 €": 89.0,
        }
        for raw, expected in cases.items():
            with self.subTest(raw=raw):
                self.assertEqual(parse_price(raw), expected)

    def test_invalid_values(self):
        for raw in ("", None, "Price unavailable", "€"):
            with self.subTest(raw=raw):
                self.assertIsNone(parse_price(raw))


class TextHelpersTests(SimpleTestCase):
    def test_clean_text_collapses_whitespace_without_splitting_letters(self):
        # Regression: titles used to be rendered as "R T X  4 0 7 0".
        self.assertEqual(clean_text("  RTX\n   4070   Ti "), "RTX 4070 Ti")

    def test_clean_text_truncates(self):
        self.assertEqual(len(clean_text("a" * 500)), 150)

    def test_normalize_query(self):
        self.assertEqual(normalize_query("  RTX 4070 Ti "), "rtx4070ti")


def soup(html):
    return BeautifulSoup(html, "html.parser")


class StoreParserTests(SimpleTestCase):
    """Parse trimmed-down copies of each store's markup."""

    def test_amazon_search(self):
        page = soup("""
            <div data-component-type="s-search-result">
              <h2><a href="/Some-Product/dp/B0ABCDEFGH/ref=sr_1_1?keywords=x"><span>Logitech MX Master 3S</span></a></h2>
              <img class="s-image" src="https://m.media-amazon.com/images/I/1.jpg">
              <span class="a-price"><span class="a-offscreen">99,99 €</span></span>
            </div>
            <div data-component-type="s-search-result"><h2>No price</h2></div>
        """)
        self.assertEqual(amazon.parse_search_page(page), [{
            "name": "Logitech MX Master 3S",
            "price": 99.99,
            "img": "https://m.media-amazon.com/images/I/1.jpg",
            "url": "https://www.amazon.fr/dp/B0ABCDEFGH",
        }])

    def test_amazon_sponsored_links_are_canonicalized(self):
        href = "/sspa/click?ie=UTF8&spc=abc&url=%2FBIWIN-NV7400%2Fdp%2FB0F7NRNH59%2Fref%3Dsr_1_1_sspa"
        self.assertEqual(amazon.canonical_url(href), "https://www.amazon.fr/dp/B0F7NRNH59")

    def test_alternate_listing(self):
        page = soup("""
            <a class="card" href="https://www.alternate.fr/ASUS/RTX-4070/html/product/1">
              <div class="product-name"><span>ASUS</span> Dual GeForce RTX 4070</div>
              <span class="price">€ 1.049,90</span>
              <img class="productPicture" src="/p/200x200/1.jpg">
            </a>
        """)
        [item] = alternate.parse_listing_page(page)
        self.assertEqual(item["name"], "ASUS Dual GeForce RTX 4070")
        self.assertEqual(item["price"], 1049.90)
        self.assertEqual(item["img"], "https://www.alternate.fr/p/200x200/1.jpg")

    def test_ldlc_listing_ignores_old_price(self):
        page = soup("""
            <li class="pdt-item">
              <h3><a href="/fiche/PB001.html">Samsung 990 PRO 2 To</a></h3>
              <div class="price"><div class="new-price">169€<sup>95</sup></div><div class="old-price">219€95</div></div>
              <img data-src="https://media.ldlc.com/1.jpg" src="data:image/gif;base64,xx">
            </li>
        """)
        [item] = ldlc.parse_listing_page(page)
        self.assertEqual(item["price"], 169.95)
        self.assertEqual(item["url"], "https://www.ldlc.com/fiche/PB001.html")
        self.assertEqual(item["img"], "https://media.ldlc.com/1.jpg")

    def test_materiel_best_sellers(self):
        page = soup("""
            <div class="container"><h2>Nos meilleures ventes</h2>
              <div class="c-product-block">
                <a href="/produit/1.html"><span class="c-product__title">AMD Ryzen 7 7800X3D</span></a>
                <span class="o-product__price">429€95</span>
                <span class="o-product__price o-product__price--promo">399€95</span>
                <img src="https://media.materiel.net/1.jpg">
              </div>
            </div>
        """)
        [item] = materiel.parse_home_page(page)
        self.assertEqual(item["price"], 399.95)
        self.assertEqual(item["url"], "https://www.materiel.net/produit/1.html")


def make_product(**overrides):
    fields = {
        "name": "Sony WH-1000XM5",
        "price": 349.0,
        "img": "https://example.com/a.jpg",
        "url": "https://www.amazon.fr/dp/B09XS7JWHH",
        "site": "Amazon",
        "search": "sonywh1000xm5",
    }
    fields.update(overrides)
    return Product.objects.create(**fields)


class ApiTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user("alice", "alice@example.com", "S3cure-passw0rd")

    def login(self, user=None):
        self.client.force_authenticate(user or self.user)


class AuthApiTests(ApiTestCase):
    def test_register_returns_tokens(self):
        response = self.client.post(reverse("register"), {
            "username": "bob", "email": "bob@example.com", "password": "An0ther-passw0rd",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)

    def test_register_rejects_duplicate_email_and_weak_password(self):
        response = self.client.post(reverse("register"), {
            "username": "carol", "email": "ALICE@example.com", "password": "123",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_register_reports_weak_password_on_its_field(self):
        response = self.client.post(reverse("register"), {
            "username": "carol", "email": "carol@example.com", "password": "123",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_password_reset_flow(self):
        response = self.client.post(reverse("password_reset"), {"email": "alice@example.com"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)

        uid, token = mail.outbox[0].body.split("/reset-password/")[1].split()[0].split("/")
        response = self.client.post(reverse("password_reset_confirm"), {
            "uid": uid, "token": token, "new_password": "Brand-new-passw0rd",
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("Brand-new-passw0rd"))

        # The token is single-use.
        response = self.client.post(reverse("password_reset_confirm"), {
            "uid": uid, "token": token, "new_password": "Yet-another-passw0rd",
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_password_reset_does_not_leak_unknown_emails(self):
        response = self.client.post(reverse("password_reset"), {"email": "nobody@example.com"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)


class ProductApiTests(ApiTestCase):
    @mock.patch("products.services.scrape_search")
    def test_search_scrapes_once_per_day(self, scrape):
        scrape.side_effect = lambda query: make_product(search=normalize_query(query))

        first = self.client.get(reverse("search"), {"q": "Sony WH 1000XM5"})
        second = self.client.get(reverse("search"), {"q": "sony wh1000xm5"})

        self.assertEqual(first.status_code, 200)
        self.assertEqual(len(first.data["results"]["amazon"]), 1)
        self.assertEqual(second.data["results"], first.data["results"])
        scrape.assert_called_once()

    def test_search_requires_query(self):
        self.assertEqual(self.client.get(reverse("search")).status_code, 400)

    def test_price_history_is_scoped_to_the_store(self):
        product = make_product(price=349)
        make_product(price=329)
        make_product(price=10, site="LDLC")
        response = self.client.get(reverse("price_history", args=[product.id]))
        self.assertEqual([point["price"] for point in response.data["history"]], [329])

    @mock.patch("products.views.recommend_products", side_effect=AIUnavailableError("down"))
    def test_ai_unavailable_returns_503(self, _):
        response = self.client.post(reverse("ai_recommend"), {"prompt": "A laptop"}, format="json")
        self.assertEqual(response.status_code, 503)

    def test_admin_stats_requires_staff(self):
        self.login()
        self.assertEqual(self.client.get(reverse("admin_stats")).status_code, 403)
        admin = User.objects.create_superuser("root", "root@example.com", "Adm1n-passw0rd")
        self.login(admin)
        self.assertEqual(self.client.get(reverse("admin_stats")).status_code, 200)


class FavoriteApiTests(ApiTestCase):
    def test_requires_authentication(self):
        self.assertEqual(self.client.get(reverse("favorites")).status_code, 401)

    def test_add_list_and_remove(self):
        self.login()
        product = make_product()

        self.assertEqual(self.client.post(reverse("favorites"), {"product_id": product.id}).status_code, 201)
        self.assertEqual(self.client.post(reverse("favorites"), {"product_id": product.id}).status_code, 409)
        self.assertEqual(self.client.post(reverse("favorites"), {"product_id": 9999}).status_code, 404)

        listing = self.client.get(reverse("favorites"))
        self.assertEqual([fav["product"]["id"] for fav in listing.data], [product.id])

        url = reverse("favorite_detail", args=[product.id])
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.client.delete(url).status_code, 404)

    @mock.patch("products.services._check_price", return_value=299.0)
    def test_refresh_prices_moves_favorite_instead_of_duplicating(self, _):
        product = make_product(price=349.0)
        Favorite.objects.create(user=self.user, product=product)

        summary = refresh_favorite_prices(self.user)

        self.assertEqual(summary, {"checked": 1, "updated": 1, "failed": 0})
        favorites = Favorite.objects.filter(user=self.user)
        self.assertEqual(favorites.count(), 1)
        self.assertEqual(favorites.get().product.price, 299.0)

        self.login()
        [favorite] = self.client.get(reverse("favorites")).data
        self.assertEqual(favorite["previous_price"], 349.0)
