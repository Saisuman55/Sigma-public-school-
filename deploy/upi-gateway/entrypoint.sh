#!/usr/bin/env bash
set -euo pipefail

cd /var/www/html

# Create .env from container environment if missing (needed by Laravel artisan/installer)
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
  else
    touch .env
  fi
fi

# Generate APP_KEY automatically if not provided
if ! grep -q '^APP_KEY=base64:' .env && [ -z "${APP_KEY:-}" ]; then
  php artisan key:generate --force --no-interaction || true
fi

# Run migrations only if DB is already configured and reachable
if [ -n "${DB_HOST:-}" ] && [ -n "${DB_DATABASE:-}" ]; then
  php artisan migrate --force --no-interaction || true
fi

php artisan storage:link --no-interaction 2>/dev/null || true
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

exec /usr/bin/supervisord -c /etc/supervisord.conf
