#!/bin/bash
# PostgreSQL init script izinlerini düzelt

echo "PostgreSQL init script izinlerini düzeltiliyor..."

# Init script dizinine git
cd "$(dirname "$0")/infra/postgres/init" || exit 1

# Dosya izinlerini düzelt
echo "Dosya izinleri düzeltiliyor..."
chmod 644 *.sql 2>/dev/null || echo "SQL dosyaları bulunamadı veya izin verilemedi"

# Dizin izinlerini düzelt
echo "Dizin izinleri düzeltiliyor..."
chmod 755 .

# Sahiplik kontrolü (gerekirse)
if [ -n "$SUDO_USER" ]; then
    echo "Sahiplik düzeltiliyor..."
    chown -R "$SUDO_USER:$SUDO_USER" .
fi

echo "İzinler düzeltildi!"
echo ""
echo "Kontrol için:"
ls -la

echo ""
echo "Şimdi PostgreSQL'i yeniden başlatabilirsiniz:"
echo "  docker compose down -v"
echo "  docker compose up -d postgres"

