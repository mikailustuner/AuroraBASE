#!/bin/bash

echo "============================================"
echo "SERTIFIKA KONTROL SCRIPT'I"
echo "============================================"
echo ""

# Container içinde sertifika dosyalarını kontrol et
echo "1. Container içinde sertifika dosyalarını kontrol ediliyor..."
docker-compose exec traefik ls -la /etc/letsencrypt/live/udkdigital.cloud/

echo ""
echo "2. Sertifika dosyalarının içeriği kontrol ediliyor..."
echo ""

echo "--- fullchain.pem (ilk 5 satır) ---"
docker-compose exec traefik head -5 /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem 2>&1

echo ""
echo "--- privkey.pem (ilk 5 satır) ---"
docker-compose exec traefik head -5 /etc/letsencrypt/live/udkdigital.cloud/privkey.pem 2>&1

echo ""
echo "3. Symlink'lerin hedefini kontrol ediliyor..."
docker-compose exec traefik readlink -f /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem

echo ""
echo "4. Archive dizini kontrol ediliyor..."
docker-compose exec traefik ls -la /etc/letsencrypt/archive/udkdigital.cloud/ 2>&1

echo ""
echo "============================================"
echo "KONTROL TAMAMLANDI"
echo "============================================"

