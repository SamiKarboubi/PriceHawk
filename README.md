<div align="center">

# PriceHawk

**Real-time tech price comparison across French retailers, with price tracking and a local AI shopping advisor.**

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-5.1-092E20?logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

![Home page](docs/screenshots/home.png)

</div>

## Overview

PriceHawk searches **Amazon.fr, LDLC, Materiel.net and Alternate** at the same time, puts every offer
side by side and highlights the cheapest one. Each scrape is stored, which builds a price history for
every product. Signed-in users can save favorites, refresh their prices on demand and spot price drops,
while a local LLM (Llama 3.1 through Ollama) recommends products and summarizes their specifications.

## Features

- **Multi-store search**: the four stores are scraped in parallel; results are cached for the day so
  repeated searches are instant.
- **Smart results view**: filter by store and maximum price, sort by price, switch between a unified
  grid and a per-store comparison, with a "Best price" badge on the cheapest offer.
- **Price history**: an interactive chart with current, lowest and highest price for any product.
- **Favorites and price alerts**: refresh the live price of every favorite in one click and see the
  trend (percentage change, previous price, total savings).
- **AI shopping advisor**: describe a need in plain language and get five concrete product suggestions,
  each one linked to a price comparison. Search results also get a short AI overview of the product.
- **Daily best sellers** from every store on the home page.
- **Accounts**: JWT authentication with silent token refresh, and a secure password reset by email
  (single-use, time-limited token).
- **Admin dashboard** with scraping and favorites statistics per store (superusers only).
- **Resilient scraping**: header rotation, retries, a headless Chrome fallback for pages protected by
  bot challenges or rendered with JavaScript, and one failing store never breaks a search.

## Screenshots

| Search results | Favorites |
| --- | --- |
| ![Search](docs/screenshots/search.png) | ![Favorites](docs/screenshots/favorites.png) |

| Admin dashboard |
| --- |
| ![Dashboard](docs/screenshots/dashboard.png) |

## Tech stack

| Layer | Technologies |
| --- | --- |
| Backend | Django 5, Django REST Framework, Simple JWT, PostgreSQL (SQLite in development) |
| Scraping | Requests, BeautifulSoup, Selenium with headless Chromium, thread pool for concurrency |
| AI | LangChain with Ollama (Llama 3.1 by default), running locally |
| Frontend | React 19, React Router 7, Tailwind CSS, Chart.js, Lucide icons, Vite |
| Infrastructure | Docker, Docker Compose, Nginx, Gunicorn, GitHub Actions |

## Architecture

```mermaid
flowchart LR
    Browser["React SPA"] -->|"/api"| Nginx
    Nginx -->|static files| Browser
    Nginx --> Django["Django REST API<br/>(Gunicorn)"]
    Django --> DB[(PostgreSQL)]
    Django --> Scrapers["Store scrapers<br/>(thread pool)"]
    Scrapers --> Amazon & LDLC & Materiel["Materiel.net"] & Alternate
    Django --> Ollama["Ollama<br/>(local LLM)"]
```

The request flow of a search:

1. The API normalizes the query (`"RTX 5070"` and `"rtx5070"` share the same cache key).
2. If no offer was stored today for this query, the four scrapers run concurrently. Each one returns
   plain dictionaries and only the service layer writes to the database.
3. Offers are returned grouped by store and paginated; filtering and sorting happen client side.

## Getting started

### With Docker (recommended)

Requirements: Docker with Docker Compose.

```bash
cp .env.example .env          # then edit the secret key and admin password
docker compose up --build
```

Open <http://localhost:8080>. The admin account defined in `.env` gives access to `/dashboard` and to
the Django admin at `/admin`.

To enable the AI features, start the optional Ollama service and download the model once:

```bash
docker compose --profile ai up -d
docker compose exec ollama ollama pull llama3.1
```

If Ollama already runs on your machine, set `OLLAMA_BASE_URL=http://host.docker.internal:11434` instead.
Without Ollama the application works normally; the AI sections simply stay hidden or report that the
assistant is unavailable.

### Local development

Requirements: Python 3.12+, Node.js 18+, and optionally Google Chrome (headless fallback) and Ollama.

```bash
# Backend (http://127.0.0.1:8000)
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

```bash
# Frontend (http://127.0.0.1:5173)
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to Django, so no CORS setup is needed. In development, password
reset emails are printed in the Django console.

## Configuration

The backend is configured with environment variables (see `backend/.env.example` and `.env.example`).

| Variable | Default | Description |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | development key | Secret key, **must** be set in production |
| `DJANGO_DEBUG` | `true` | Debug mode |
| `DJANGO_ALLOWED_HOSTS` | `127.0.0.1,localhost` | Comma separated host names |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST` | unset | Use PostgreSQL when `POSTGRES_DB` is set, SQLite otherwise |
| `FRONTEND_URL` | `http://127.0.0.1:5173` | Base URL used in password reset links |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama server |
| `OLLAMA_MODEL` | `llama3.1` | Model used by the AI assistant |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | unset | SMTP server; emails go to the console when unset |
| `CHROME_BIN`, `CHROMEDRIVER_PATH` | unset | Custom Chrome binaries for the headless fallback |

## API reference

All endpoints are served under `/api/`. Authenticated endpoints expect an `Authorization: Bearer <access token>` header.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register/` | | Create an account, returns JWT tokens |
| `POST` | `/auth/token/` | | Obtain an access and a refresh token |
| `POST` | `/auth/token/refresh/` | | Refresh the access token |
| `GET` | `/auth/me/` | | Current user |
| `POST` | `/auth/password-reset/` | | Email a password reset link |
| `POST` | `/auth/password-reset/confirm/` | | Set a new password from a reset link |
| `GET` | `/products/search/?q=&page=` | | Offers of every store for a query |
| `GET` | `/products/best-sellers/` | | Best sellers of the day, per store |
| `GET` | `/products/<id>/history/` | | Price history of a product |
| `GET` / `POST` | `/favorites/` | Yes | List favorites / add one (`{"product_id": 1}`) |
| `DELETE` | `/favorites/<product_id>/` | Yes | Remove a favorite |
| `POST` | `/favorites/refresh-prices/` | Yes | Re-scrape the price of every favorite |
| `POST` | `/ai/recommend/` | | Product recommendations (`{"prompt": "..."}`) |
| `POST` | `/ai/describe/` | | Short technical overview (`{"product": "..."}`) |
| `GET` | `/admin/stats/` | Admin | Dashboard statistics |

## Project structure

```
.
├── backend/
│   ├── config/                 # Django settings and root URLs
│   ├── products/
│   │   ├── scrapers/           # One module per store + shared helpers (base.py)
│   │   ├── services.py         # Concurrency, caching, price refresh and history
│   │   ├── ai_assistant.py     # LangChain prompts for the local LLM
│   │   ├── views.py, urls.py   # REST API
│   │   └── tests.py            # Parsers, scrapers (HTML fixtures) and API tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                # Axios client with token refresh
│   │   ├── components/         # Layout, product card, charts, modals...
│   │   ├── context/            # Authentication and notifications
│   │   ├── hooks/              # Favorites state
│   │   └── pages/              # Home, Search, Favorites, Dashboard, auth pages
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Tests

```bash
cd backend && python manage.py test       # price parsing, store parsers, API endpoints
cd frontend && npm run lint && npm run build
```

The test suite never hits the real stores: scrapers are tested against trimmed HTML fixtures and the
network layer is mocked. GitHub Actions runs the backend tests, the frontend lint and build, and builds
the Docker images on every push.

## Disclaimer

This project was built for learning purposes. Scraping can break whenever a store changes its markup,
and it is subject to each website's terms of use: keep the request volume low and do not use it for
commercial purposes. Prices are indicative; always check the store's page before buying.
