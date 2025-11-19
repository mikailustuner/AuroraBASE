#!/bin/bash

# Aurora Stack Kurulum Scripti
# Bu script kurulumu otomatikleştirir

set -e

echo "🚀 Aurora Stack Kurulum Başlatılıyor..."
echo ""

# Renkler
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Hata fonksiyonu
error() {
    echo -e "${RED}❌ Hata: $1${NC}" >&2
    exit 1
}

# Başarı mesajı
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Uyarı mesajı
warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# 1. Docker kontrolü
echo "📦 Docker kontrol ediliyor..."
if ! command -v docker &> /dev/null; then
    warning "Docker bulunamadı. Kuruluyor..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    success "Docker kuruldu. Lütfen 'newgrp docker' komutunu çalıştırın ve scripti tekrar başlatın."
    exit 0
else
    success "Docker kurulu: $(docker --version)"
fi

# 2. Docker Compose kontrolü
echo "📦 Docker Compose kontrol ediliyor..."
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    warning "Docker Compose bulunamadı. Kuruluyor..."
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    success "Docker Compose kuruldu"
else
    success "Docker Compose kurulu"
fi

# 3. .env dosyası kontrolü
echo "📝 .env dosyası kontrol ediliyor..."
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        warning ".env dosyası bulunamadı. .env.example'dan oluşturuluyor..."
        cp .env.example .env
        success ".env dosyası oluşturuldu"
        warning "LÜTFEN .env dosyasını düzenleyin ve gerekli değerleri doldurun!"
        echo "   nano .env"
        echo ""
        echo "Özellikle şunları değiştirin:"
        echo "  - DOMAIN_BASE"
        echo "  - POSTGRES_PASSWORD"
        echo "  - JWT_SECRET"
        echo "  - JWT_REFRESH_SECRET"
        echo "  - MINIO_ROOT_PASSWORD"
        echo "  - MINIO_SECRET_KEY"
        echo ""
        read -p "Devam etmek için Enter'a basın (önce .env dosyasını düzenleyin!)..."
    else
        error ".env.example dosyası bulunamadı!"
    fi
else
    success ".env dosyası mevcut"
fi

# 4. JWT Secret kontrolü
echo "🔐 JWT Secret kontrol ediliyor..."
if grep -q "change-me-jwt-secret" .env 2>/dev/null; then
    warning "JWT_SECRET varsayılan değerde! Güvenlik için değiştirin."
    read -p "Şimdi JWT secret oluşturmak ister misiniz? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        JWT_SECRET=$(openssl rand -base64 32)
        JWT_REFRESH_SECRET=$(openssl rand -base64 32)
        echo "Oluşturulan JWT_SECRET: $JWT_SECRET"
        echo "Oluşturulan JWT_REFRESH_SECRET: $JWT_REFRESH_SECRET"
        echo ""
        warning "Bu değerleri .env dosyasına ekleyin!"
    fi
fi

# 5. Docker servislerini başlat
echo "🐳 Docker servisleri başlatılıyor..."
if docker compose ps | grep -q "Up"; then
    warning "Bazı servisler zaten çalışıyor. Yeniden başlatılıyor..."
    docker compose down
fi

docker compose up -d
success "Docker servisleri başlatıldı"

# 6. Servislerin hazır olmasını bekle
echo "⏳ Servislerin hazır olması bekleniyor..."
sleep 10

# 7. Health check
echo "🏥 Health check yapılıyor..."
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -f http://localhost:4600/health/liveness &> /dev/null; then
        success "Control Plane hazır!"
        break
    fi
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "Bekleniyor... ($RETRY_COUNT/$MAX_RETRIES)"
    sleep 2
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    error "Control Plane hazır olmadı. Logları kontrol edin: docker compose logs aurora-control-plane"
fi

# 8. Migration
echo "🗄️  Database migration çalıştırılıyor..."
if [ -f run-migration.sh ]; then
    chmod +x run-migration.sh
    ./run-migration.sh
    success "Migration tamamlandı"
else
    warning "run-migration.sh bulunamadı. Manuel olarak çalıştırın:"
    echo "   docker compose exec aurora-control-plane npm run prisma:migrate"
fi

# 9. Özet
echo ""
echo "=========================================="
echo "🎉 Kurulum Tamamlandı!"
echo "=========================================="
echo ""
echo "📊 Servis Durumu:"
docker compose ps
echo ""
echo "🌐 Erişim:"
echo "  - Console: https://console.$(grep DOMAIN_BASE .env | cut -d '=' -f2 | tr -d '"' | tr -d "'")"
echo "  - API: https://api.$(grep DOMAIN_BASE .env | cut -d '=' -f2 | tr -d '"' | tr -d "'")"
echo "  - Health: http://localhost:4600/health/liveness"
echo ""
echo "📝 Logları görüntülemek için:"
echo "   docker compose logs -f"
echo ""
echo "🔄 Servisleri yeniden başlatmak için:"
echo "   docker compose restart"
echo ""
echo "🛑 Servisleri durdurmak için:"
echo "   docker compose down"
echo ""

