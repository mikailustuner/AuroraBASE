# JWT Secret'ları oluştur (PowerShell)

Write-Host "JWT Secret'ları oluşturuluyor..." -ForegroundColor Cyan
Write-Host ""

# Base64 encoded random string oluştur
function New-RandomBase64 {
    param([int]$Length = 32)
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return [Convert]::ToBase64String($bytes)
}

$jwtSecret = New-RandomBase64 -Length 32
$jwtRefreshSecret = New-RandomBase64 -Length 32

Write-Host "# JWT AUTHENTICATION" -ForegroundColor Yellow
Write-Host "JWT_SECRET=$jwtSecret" -ForegroundColor Green
Write-Host "JWT_REFRESH_SECRET=$jwtRefreshSecret" -ForegroundColor Green
Write-Host ""
Write-Host "Bu değerleri .env dosyanıza kopyalayın!" -ForegroundColor Cyan

