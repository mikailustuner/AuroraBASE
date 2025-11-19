# Build @aurora/shared package (PowerShell)

Write-Host "🔨 Building @aurora/shared package..." -ForegroundColor Cyan

Set-Location packages/shared

if (-not (Test-Path "node_modules")) {
    Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
}

Write-Host "🔨 Building TypeScript..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ @aurora/shared package built successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📦 dist/ folder contents:" -ForegroundColor Cyan
    if (Test-Path "dist") {
        Get-ChildItem dist
    } else {
        Write-Host "   (dist folder not found - check for build errors)" -ForegroundColor Red
    }
} else {
    Write-Host "❌ Build failed!" -ForegroundColor Red
    exit 1
}

Set-Location ../..

Write-Host ""
Write-Host "✅ Done! You can now build aurora-core:" -ForegroundColor Green
Write-Host "   cd services/aurora-core && npm run build" -ForegroundColor Cyan

