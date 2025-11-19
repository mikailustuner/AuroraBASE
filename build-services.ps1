# Aurora Stack - Servis Build Script (PowerShell)
# Bu script servisleri sırayla build eder ve hataları raporlar

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Aurora Stack - Servis Build Script" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$failedServices = @()

function Build-Service {
    param(
        [string]$ServiceName,
        [string]$Description
    )
    
    Write-Host "[BUILD] Building $ServiceName - $Description" -ForegroundColor Yellow
    Write-Host "----------------------------------------" -ForegroundColor Gray
    
    $logFile = "build-${ServiceName}.log"
    
    try {
        docker compose build --no-cache $ServiceName 2>&1 | Tee-Object -FilePath $logFile
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[SUCCESS] $ServiceName built successfully" -ForegroundColor Green
            Write-Host ""
            return $true
        } else {
            throw "Build failed with exit code $LASTEXITCODE"
        }
    } catch {
        Write-Host "[FAILED] $ServiceName build failed!" -ForegroundColor Red
        Write-Host "Check $logFile for details" -ForegroundColor Red
        Write-Host ""
        return $false
    }
}

# Shared package build (manuel)
Write-Host "[STEP 1] Building shared package..." -ForegroundColor Yellow
if (Test-Path "packages\shared") {
    Push-Location "packages\shared"
    try {
        npm install
        if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
        npm run build
        if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }
        Write-Host "[SUCCESS] Shared package built" -ForegroundColor Green
    } catch {
        Write-Host "[FAILED] Shared package build failed" -ForegroundColor Red
        exit 1
    } finally {
        Pop-Location
    }
} else {
    Write-Host "[ERROR] packages\shared directory not found" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Servis build sırası
Write-Host "[STEP 2] Building services..." -ForegroundColor Yellow
Write-Host ""

if (-not (Build-Service "aurora-control-plane" "Control Plane (Core Service)")) {
    $failedServices += "aurora-control-plane"
}

if (-not (Build-Service "aurora-auth" "Auth Service")) {
    $failedServices += "aurora-auth"
}

if (-not (Build-Service "aurora-database" "Database Service")) {
    $failedServices += "aurora-database"
}

if (-not (Build-Service "aurora-storage" "Storage Service")) {
    $failedServices += "aurora-storage"
}

if (-not (Build-Service "aurora-realtime" "Realtime Service")) {
    $failedServices += "aurora-realtime"
}

if (-not (Build-Service "aurora-functions" "Functions Service")) {
    $failedServices += "aurora-functions"
}

if (-not (Build-Service "aurora-console" "Console (Frontend)")) {
    $failedServices += "aurora-console"
}

# Özet
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Build Özeti" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

if ($failedServices.Count -eq 0) {
    Write-Host "✓ Tüm servisler başarıyla build edildi!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "✗ Başarısız servisler:" -ForegroundColor Red
    foreach ($service in $failedServices) {
        Write-Host "  - $service" -ForegroundColor Red
        Write-Host "    Log: build-${service}.log" -ForegroundColor Gray
    }
    exit 1
}

