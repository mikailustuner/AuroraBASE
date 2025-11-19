#!/bin/bash

# Aurora Stack - Servis Build Script
# Bu script servisleri sırayla build eder ve hataları raporlar

set -e  # Hata durumunda dur

echo "=========================================="
echo "Aurora Stack - Servis Build Script"
echo "=========================================="
echo ""

# Renk kodları
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Build fonksiyonu
build_service() {
    local service_name=$1
    local description=$2
    
    echo -e "${YELLOW}[BUILD]${NC} Building $service_name - $description"
    echo "----------------------------------------"
    
    if docker compose build --no-cache "$service_name" 2>&1 | tee "/tmp/build-${service_name}.log"; then
        echo -e "${GREEN}[SUCCESS]${NC} $service_name built successfully"
        echo ""
        return 0
    else
        echo -e "${RED}[FAILED]${NC} $service_name build failed!"
        echo -e "${RED}Check /tmp/build-${service_name}.log for details${NC}"
        echo ""
        return 1
    fi
}

# Shared package build (manuel)
echo -e "${YELLOW}[STEP 1]${NC} Building shared package..."
if [ -d "packages/shared" ]; then
    cd packages/shared
    if npm install && npm run build; then
        echo -e "${GREEN}[SUCCESS]${NC} Shared package built"
        cd ../..
    else
        echo -e "${RED}[FAILED]${NC} Shared package build failed"
        exit 1
    fi
else
    echo -e "${RED}[ERROR]${NC} packages/shared directory not found"
    exit 1
fi
echo ""

# Servis build sırası
FAILED_SERVICES=()

build_service "aurora-control-plane" "Control Plane (Core Service)" || FAILED_SERVICES+=("aurora-control-plane")
build_service "aurora-auth" "Auth Service" || FAILED_SERVICES+=("aurora-auth")
build_service "aurora-database" "Database Service" || FAILED_SERVICES+=("aurora-database")
build_service "aurora-storage" "Storage Service" || FAILED_SERVICES+=("aurora-storage")
build_service "aurora-realtime" "Realtime Service" || FAILED_SERVICES+=("aurora-realtime")
build_service "aurora-functions" "Functions Service" || FAILED_SERVICES+=("aurora-functions")
build_service "aurora-console" "Console (Frontend)" || FAILED_SERVICES+=("aurora-console")

# Özet
echo "=========================================="
echo "Build Özeti"
echo "=========================================="

if [ ${#FAILED_SERVICES[@]} -eq 0 ]; then
    echo -e "${GREEN}✓ Tüm servisler başarıyla build edildi!${NC}"
    exit 0
else
    echo -e "${RED}✗ Başarısız servisler:${NC}"
    for service in "${FAILED_SERVICES[@]}"; do
        echo -e "  ${RED}- $service${NC}"
        echo -e "    Log: /tmp/build-${service}.log"
    done
    exit 1
fi

