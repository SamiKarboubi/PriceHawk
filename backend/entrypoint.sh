#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py collectstatic --noinput >/dev/null

# Optional admin account, created once from environment variables.
if [ -n "$DJANGO_SUPERUSER_USERNAME" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
    python manage.py createsuperuser --noinput \
        --username "$DJANGO_SUPERUSER_USERNAME" \
        --email "${DJANGO_SUPERUSER_EMAIL:-admin@example.com}" 2>/dev/null \
        || echo "Superuser '$DJANGO_SUPERUSER_USERNAME' already exists."
fi

exec "$@"
