# syntax=docker/dockerfile:1
# Pink Stock — multi-stage build
#   php-base : PHP-FPM 8.3 + required extensions
#   vendor   : composer install (no dev packages)
#   frontend : npm ci + npm run build (React/TS/Vite)
#   app      : runs PHP-FPM as www-data (target for the "app" service)
#   web      : Nginx unprivileged serving public/ (target for the "web" service)

FROM php:8.3.36-fpm-alpine3.24 AS php-base
RUN apk add --no-cache icu-libs libpng libjpeg-turbo freetype libzip \
 && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev libpng-dev libjpeg-turbo-dev freetype-dev libzip-dev \
 && docker-php-ext-configure gd --with-freetype --with-jpeg \
 && docker-php-ext-install -j"$(nproc)" gd intl zip bcmath opcache \
 && apk del .build-deps \
 && php -m | grep -qi pdo_sqlite

# ---------------------------------------------------------------
FROM php-base AS vendor
COPY --from=composer:2.11.3 /usr/bin/composer /usr/bin/composer
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist --no-progress
COPY . .
RUN rm -f bootstrap/cache/*.php \
 && composer dump-autoload --optimize --no-dev --no-interaction \
 && php artisan package:discover --ansi

# ---------------------------------------------------------------
FROM node:22.23.5-alpine3.24 AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.js ./
COPY resources ./resources
RUN npm run build

# ---------------------------------------------------------------
FROM php-base AS app
WORKDIR /var/www/html

COPY docker/php/app.ini /usr/local/etc/php/conf.d/zz-app.ini
COPY docker/entrypoint.sh /usr/local/bin/pink-entrypoint
COPY docker/bin/ /usr/local/bin/
# Strip Windows CRLF line endings (files may come from a Windows checkout)
RUN sed -i 's/\r$//' /usr/local/etc/php/conf.d/zz-app.ini /usr/local/bin/pink-entrypoint \
        /usr/local/bin/backup-db /usr/local/bin/restore-db /usr/local/bin/backup-uploads /usr/local/bin/restore-uploads \
 && chmod 755 /usr/local/bin/pink-entrypoint /usr/local/bin/backup-db /usr/local/bin/restore-db \
        /usr/local/bin/backup-uploads /usr/local/bin/restore-uploads

# Application code is owned by root (read-only for the app); only data dirs are writable.
COPY --from=vendor /app /var/www/html
COPY --from=frontend /app/public/build /var/www/html/public/build
RUN mkdir -p storage/app/public storage/app/private storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs bootstrap/cache /var/www/data \
 && rm -rf public/storage && ln -s ../storage/app/public public/storage \
 && chown -R www-data:www-data storage bootstrap/cache /var/www/data

USER www-data
ENTRYPOINT ["pink-entrypoint"]
CMD ["php-fpm"]

# ---------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:1.29.3-alpine AS web
USER root
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=app /var/www/html/public /var/www/html/public
# The uploads mount point is owned by www-data (uid 82, as in the app image): the shared
# "uploads" volume takes its ownership from whichever container mounts it first.
RUN sed -i 's/\r$//' /etc/nginx/conf.d/default.conf \
 && rm -rf /var/www/html/public/storage \
 && mkdir -p /var/www/html/storage/app/public \
 && chown 82:82 /var/www/html/storage/app/public \
 && ln -s /var/www/html/storage/app/public /var/www/html/public/storage
USER nginx
