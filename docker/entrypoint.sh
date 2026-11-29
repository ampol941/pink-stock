#!/bin/sh
# Pink Stock container start-up: prepare DB, migrate, cache config, then run PHP-FPM.
set -e
cd /var/www/html

# Only do the start-up work for the main process (not for "docker compose run app php artisan ...")
if [ "$1" = "php-fpm" ]; then
    rm -f /tmp/app-ready

    if [ -z "$APP_KEY" ]; then
        echo "[pink-stock] ERROR: APP_KEY ว่างอยู่ — สร้างคีย์ด้วย:" >&2
        echo "  docker compose run --rm --no-deps app php artisan key:generate --show" >&2
        echo "  แล้วนำค่าที่ได้ (base64:...) ไปใส่ APP_KEY= ในไฟล์ .env" >&2
        exit 1
    fi

    db="${DB_DATABASE:-/var/www/data/database.sqlite}"
    [ -f "$db" ] || touch "$db"

    php artisan migrate --force --no-interaction

    users=$(php -r '$p = new PDO("sqlite:" . $argv[1]); echo $p->query("SELECT COUNT(*) FROM users")->fetchColumn();' "$db")
    if [ "$users" = "0" ] && [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
        echo "[pink-stock] ฐานข้อมูลว่าง — ใส่ข้อมูลตัวอย่าง (admin / staff, รหัสผ่าน password123)"
        if ! php artisan db:seed --force --no-interaction; then
            # Database had no users = no real data yet; reset it so the next start can seed cleanly.
            echo "[pink-stock] ERROR: ใส่ข้อมูลตัวอย่างไม่สำเร็จ — ล้างฐานข้อมูลที่ยังว่างแล้วจะลองใหม่ตอนเริ่มครั้งถัดไป" >&2
            php artisan migrate:fresh --force --no-interaction >/dev/null 2>&1 || true
            exit 1
        fi
    fi

    php artisan optimize --no-interaction
    touch /tmp/app-ready
    echo "[pink-stock] พร้อมใช้งาน"
fi

exec "$@"
