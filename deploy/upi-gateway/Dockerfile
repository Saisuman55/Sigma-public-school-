FROM php:8.2-fpm-alpine AS base

# Install system dependencies & PHP extensions required by Laravel 12 / mynkdev-21/upi-gateway
RUN apk add --no-cache \
    bash \
    curl \
    git \
    nginx \
    supervisor \
    icu-dev \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libzip-dev \
    oniguruma-dev \
    libxml2-dev \
    nodejs \
    npm \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        mbstring \
        xml \
        bcmath \
        gd \
        zip \
        intl \
        opcache

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Clone pinned commit of mynkdev-21/upi-gateway
ARG UPI_GATEWAY_COMMIT=1c221cfcd2cad3d638b6ecb34574446ff26bb274
RUN git clone https://github.com/mynkdev-21/upi-gateway.git . \
    && git checkout "${UPI_GATEWAY_COMMIT}" \
    && rm -rf .git

# Install PHP & Node dependencies and build frontend assets
RUN composer install --no-dev --optimize-autoloader --no-interaction \
    && if [ -f package-lock.json ]; then npm ci && npm run build && rm -rf node_modules; fi

# Ensure writable storage & cache directories
RUN mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache storage/logs bootstrap/cache \
    && chown -R www-data:www-data /var/www/html \
    && chmod -R 775 storage bootstrap/cache

# Configure Nginx (document root strictly public/) and Supervisor
COPY nginx.conf /etc/nginx/http.d/default.conf
COPY supervisord.conf /etc/supervisord.conf
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/ || exit 1

ENTRYPOINT ["/entrypoint.sh"]
