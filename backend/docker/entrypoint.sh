#!/usr/bin/env bash
set -euo pipefail

cd /var/www/html

if [ ! -f .env ] && [ -f .env.example ]; then
    cp .env.example .env
fi

if [ -z "${APP_KEY:-}" ]; then
    if ! grep -qE '^APP_KEY=base64:.+' .env 2>/dev/null; then
        php artisan key:generate --force --no-interaction
    fi
fi

mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs storage/fonts bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache
chmod -R 777 storage bootstrap/cache

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    echo "[entrypoint] Running database migrations..."
    php artisan migrate --force --no-interaction
fi

if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    echo "[entrypoint] Running database seeders..."
    php artisan db:seed --force --no-interaction
fi

if [ "$#" -gt 0 ]; then
    exec "$@"
fi

echo "[entrypoint] Starting PHP-FPM and Nginx on port 8000..."
php-fpm -D
exec nginx -g "daemon off;"
