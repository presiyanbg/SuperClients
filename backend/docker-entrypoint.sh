#!/bin/sh
set -e

php artisan migrate --force
php artisan admin:seed

exec "$@"
