# Docker Build Sırası

Bu dosya, servislerin build sırasını ve bağımlılıklarını gösterir.

## Build Sırası (Bağımlılık Sırasına Göre)

### 1. Shared Package (Manuel - Önce Build Edilmeli)
```bash
cd packages/shared
npm install
npm run build
cd ../..
```

### 2. Aurora Control Plane (Temel Servis)
```bash
docker compose build --no-cache aurora-control-plane
```
**Bağımlılıklar:** Shared package, postgres, redis, minio, nats  
**Durum:** ✅ Build başarılı (kullanıcı onayladı)

### 3. Aurora Auth
```bash
docker compose build --no-cache aurora-auth
```
**Bağımlılıklar:** Control plane, postgres, redis

### 4. Aurora Database
```bash
docker compose build --no-cache aurora-database
```
**Bağımlılıklar:** Control plane, auth service

### 5. Aurora Storage
```bash
docker compose build --no-cache aurora-storage
```
**Bağımlılıklar:** Control plane, minio

### 6. Aurora Realtime
```bash
docker compose build --no-cache aurora-realtime
```
**Bağımlılıklar:** Control plane

### 7. Aurora Functions
```bash
docker compose build --no-cache aurora-functions
```
**Bağımlılıklar:** Control plane, postgres

### 8. Aurora Console (Frontend)
```bash
docker compose build --no-cache aurora-console
```
**Bağımlılıklar:** Control plane

## Otomatik Build Script

### Windows (PowerShell)
```powershell
.\build-services.ps1
```

### Linux/Mac (Bash)
```bash
chmod +x build-services.sh
./build-services.sh
```

## Manuel Build (Tek Tek)

Her servisi tek tek build edip hataları görmek için:

```bash
# 1. Shared package
cd packages/shared && npm install && npm run build && cd ../..

# 2. Control Plane
docker compose build --no-cache aurora-control-plane

# 3. Auth
docker compose build --no-cache aurora-auth

# 4. Database
docker compose build --no-cache aurora-database

# 5. Storage
docker compose build --no-cache aurora-storage

# 6. Realtime
docker compose build --no-cache aurora-realtime

# 7. Functions
docker compose build --no-cache aurora-functions

# 8. Console
docker compose build --no-cache aurora-console
```

## Sorun Giderme

Eğer bir servis build olmazsa:
1. Hata mesajını kaydedin
2. Önceki servislerin build olduğundan emin olun
3. Shared package'ın build edildiğinden emin olun
4. Cache'i temizleyin: `docker compose build --no-cache <service-name>`
5. Log dosyasını kontrol edin: `build-<service-name>.log`

## Tüm Servisleri Tek Seferde Build

```bash
docker compose build --no-cache
```
