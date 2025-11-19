#!/bin/bash
# Prisma migration çalıştır

echo "Prisma migration çalıştırılıyor..."

# Container çalışıyor mu kontrol et
if ! docker-compose ps aurora-core | grep -q "Up"; then
    echo "HATA: aurora-core container'ı çalışmıyor!"
    echo "Önce container'ı başlat: docker-compose up -d aurora-core"
    exit 1
fi

# Migration çalıştır (entrypoint script üzerinden, böylece DATABASE_URL set edilir)
echo "Migration deploy ediliyor..."
docker-compose exec aurora-core /entrypoint.sh npm run prisma:migrate

# Prisma client generate (güvenlik için)
echo "Prisma client generate ediliyor..."
docker-compose exec aurora-core /entrypoint.sh npm run prisma:generate

echo "Migration tamamlandı!"
echo ""
echo "Backend'i yeniden başlatmak için:"
echo "  docker-compose restart aurora-core"

