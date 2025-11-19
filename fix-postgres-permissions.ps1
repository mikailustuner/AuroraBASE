# PostgreSQL init script izinlerini düzelt (PowerShell - Windows)

Write-Host "PostgreSQL init script izinlerini düzeltiliyor..." -ForegroundColor Yellow

$initDir = Join-Path $PSScriptRoot "infra\postgres\init"

if (-not (Test-Path $initDir)) {
    Write-Host "Init dizini bulunamadı: $initDir" -ForegroundColor Red
    exit 1
}

Write-Host "Dizin: $initDir" -ForegroundColor Cyan

# WSL kullanıyorsan
$wslDistro = wsl -l -q | Select-Object -First 1
if ($wslDistro) {
    Write-Host "WSL kullanılıyor: $wslDistro" -ForegroundColor Cyan
    
    # Windows path'ini WSL path'ine çevir
    $wslPath = $initDir -replace '\\', '/' -replace '^([A-Z]):', '/mnt/$1' -replace '([A-Z])', {$_.Value.ToLower()}
    
    Write-Host "WSL path: $wslPath" -ForegroundColor Cyan
    
    # WSL'de chmod çalıştır
    wsl -d $wslDistro -e bash -c "cd '$wslPath' && chmod 644 *.sql && chmod 755 . && ls -la"
    
    Write-Host "İzinler düzeltildi!" -ForegroundColor Green
} else {
    Write-Host "WSL bulunamadı. Manuel olarak izinleri düzeltmeniz gerekebilir." -ForegroundColor Yellow
    Write-Host "Docker Desktop kullanıyorsanız, init script'lerinin okunabilir olduğundan emin olun." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "PostgreSQL'i yeniden başlatmak için:" -ForegroundColor Cyan
Write-Host "  docker compose down -v" -ForegroundColor White
Write-Host "  docker compose up -d postgres" -ForegroundColor White

