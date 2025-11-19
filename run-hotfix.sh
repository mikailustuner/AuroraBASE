#!/bin/bash

# ============================================
# AURORA CLOUD DATABASE HOTFIX RUNNER
# ============================================
# Bu script hotfix.sql dosyasını PostgreSQL'e uygular
# ============================================

set -e

echo "============================================"
echo "AURORA CLOUD DATABASE HOTFIX"
echo "============================================"
echo ""

# PostgreSQL container'ını kontrol et
POSTGRES_CONTAINER=$(docker-compose ps -q postgres 2>/dev/null || echo "")

if [ -z "$POSTGRES_CONTAINER" ]; then
    echo "❌ HATA: PostgreSQL container'ı bulunamadı!"
    echo "   docker-compose up -d postgres komutunu çalıştırın."
    exit 1
fi

echo "✅ PostgreSQL container bulundu: $POSTGRES_CONTAINER"
echo ""

# .env dosyasından database bilgilerini oku
if [ -f .env ]; then
    source .env
fi

DB_USER=${POSTGRES_USER:-aurora}
DB_NAME=${POSTGRES_DB:-aurora-core}
DB_PASSWORD=${POSTGRES_PASSWORD:-change_me_postgres}

echo "📋 Database Bilgileri:"
echo "   User: $DB_USER"
echo "   Database: $DB_NAME"
echo ""

# hotfix.sql dosyasını container'a kopyala
echo "📦 hotfix.sql dosyası container'a kopyalanıyor..."
docker cp hotfix.sql $POSTGRES_CONTAINER:/tmp/hotfix.sql

if [ $? -ne 0 ]; then
    echo "❌ HATA: hotfix.sql dosyası container'a kopyalanamadı!"
    exit 1
fi

echo "✅ Dosya kopyalandı"
echo ""

# SQL script'ini çalıştır
echo "🚀 Hotfix script'i çalıştırılıyor..."
echo ""

docker-compose exec -T postgres psql -U $DB_USER -d $DB_NAME -f /tmp/hotfix.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "============================================"
    echo "✅ HOTFIX BAŞARIYLA TAMAMLANDI!"
    echo "============================================"
    echo ""
    echo "Tablolar oluşturuldu. Servisleri yeniden başlatabilirsiniz:"
    echo "   docker-compose restart aurora-core aurora-auth aurora-functions"
    echo ""
else
    echo ""
    echo "============================================"
    echo "❌ HOTFIX BAŞARISIZ!"
    echo "============================================"
    echo ""
    echo "Hata detayları için yukarıdaki çıktıyı kontrol edin."
    exit 1
fi

