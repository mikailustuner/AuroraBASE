# Prisma migration çalıştır (PowerShell)

Write-Host "Prisma migration çalıştırılıyor..." -ForegroundColor Cyan

# Container çalışıyor mu kontrol et
$status = docker compose ps aurora-core 2>&1
if ($status -notmatch "Up") {
    Write-Host "HATA: aurora-core container'ı çalışmıyor!" -ForegroundColor Red
    Write-Host "Önce container'ı başlat: docker compose up -d aurora-core" -ForegroundColor Yellow
    exit 1
}

# Migration çalıştır (entrypoint script üzerinden, böylece DATABASE_URL set edilir)
Write-Host "Migration deploy ediliyor..." -ForegroundColor Yellow
docker-compose exec aurora-core /entrypoint.sh npm run prisma:migrate

# Prisma client generate
Write-Host "Prisma client generate ediliyor..." -ForegroundColor Yellow
docker-compose exec aurora-core /entrypoint.sh npm run prisma:generate

Write-Host "Migration tamamlandı!" -ForegroundColor Green
Write-Host ""
Write-Host "Backend'i yeniden başlatmak için:" -ForegroundColor Cyan
Write-Host "  docker compose restart aurora-core" -ForegroundColor White

