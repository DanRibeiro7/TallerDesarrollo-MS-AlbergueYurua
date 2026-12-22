# Etapa 1: instalar dependencias PHP mediante Composer
FROM composer:2 AS dependencias

WORKDIR /app

COPY composer.json composer.lock ./

RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --optimize-autoloader

# Etapa 2: microservicio Recepcion
FROM php:8.2-cli

# Extension de conexion con MySQL
RUN docker-php-ext-install pdo_mysql

WORKDIR /app

# Copiar codigo del microservicio
COPY . /app

# Incorporar dependencias instaladas por Composer
COPY --from=dependencias /app/vendor /app/vendor

EXPOSE 8000

CMD ["php", "-S", "0.0.0.0:8000", "-t", "/app"]
