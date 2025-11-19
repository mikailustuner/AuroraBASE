#!/bin/bash
# Backend durumunu kontrol et

echo "=== Backend Durum Kontrolü ==="
echo ""

# 1. Container durumu
echo "1. Container Durumu:"
docker compose ps aurora-core
echo ""

# 2. Backend logları (son 50 satır)
echo "2. Son 50 Satır Log:"
docker compose logs --tail=50 aurora-core
echo ""

# 3. Port kontrolü
echo "3. Port 4600 Kontrolü:"
if command -v netstat &> /dev/null; then
    netstat -tulpn | grep 4600 || echo "Port 4600 dinlenmiyor"
elif command -v ss &> /dev/null; then
    ss -tulpn | grep 4600 || echo "Port 4600 dinlenmiyor"
else
    echo "netstat veya ss bulunamadı"
fi
echo ""

# 4. Health check
echo "4. Health Check:"
curl -f http://localhost:4600/health 2>/dev/null && echo "✓ Backend çalışıyor" || echo "✗ Backend'e ulaşılamıyor"
echo ""

# 5. Login endpoint test
echo "5. Login Endpoint Test:"
curl -X POST http://localhost:4600/auth/login \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:5173" \
  -d '{"username":"aurora","password":"change_me_postgres"}' \
  2>/dev/null | head -c 200
echo ""
echo ""

echo "=== Öneriler ==="
echo "Eğer backend çalışmıyorsa:"
echo "  docker compose logs -f aurora-core"
echo "  docker compose restart aurora-core"
echo "  docker compose up -d aurora-core"

