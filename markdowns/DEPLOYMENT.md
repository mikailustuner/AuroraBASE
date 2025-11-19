# Deployment Guide

## Yeni Bağımlılıklar Eklendikten Sonra

### 1. Docker ile Deploy (Önerilen)

```bash
# Tüm servisleri rebuild et (yeni bağımlılıklar yüklenecek)
docker-compose build

# Servisleri başlat
docker-compose up -d

# Logları kontrol et
docker-compose logs -f aurora-core
docker-compose logs -f aurora-console
```

### 2. Prisma Migration (Yeni Schema Değişiklikleri İçin)

Yeni `AdminUser` ve `Session` modelleri eklendi. Migration çalıştır:

```bash
# Container içinde migration çalıştır
docker-compose exec aurora-core npm run prisma:migrate

# VEYA container'a girip manuel çalıştır
docker-compose exec aurora-core sh
npm run prisma:migrate
```

### 3. Local Development İçin (Opsiyonel)

Eğer local development yapıyorsan:

```bash
# Backend için
cd services/aurora-core
npm install --legacy-peer-deps
npm run prisma:generate

# Frontend için
cd apps/aurora-console
npm install
```

## Environment Variables

`.env` dosyasına eklemen gereken yeni değişkenler:

```env
# JWT Secrets (güvenlik için değiştir!)
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this

# JWT Expiration (opsiyonel, varsayılan değerler var)
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

## İlk Kurulum Adımları

1. **Environment Variables Ayarla:**
   ```bash
   cp .env.example .env  # Eğer varsa
   # .env dosyasını düzenle
   ```

2. **Docker Build ve Start:**
   ```bash
   docker-compose build
   docker-compose up -d
   ```

3. **Prisma Migration:**
   ```bash
   docker-compose exec aurora-core npm run prisma:migrate
   ```

4. **Health Check:**
   ```bash
   curl http://localhost:4600/health
   ```

5. **Login:**
   - Tarayıcıda `http://localhost:5173` veya `https://udkdigital.cloud` aç
   - POSTGRES_USER ve POSTGRES_PASSWORD ile giriş yap

## Troubleshooting

### Build Hatası
```bash
# Cache'i temizle ve yeniden build et
docker-compose build --no-cache
```

### Prisma Client Hatası
```bash
# Container içinde Prisma generate çalıştır
docker-compose exec aurora-core npm run prisma:generate
```

### Port Çakışması
```bash
# Hangi portlar kullanılıyor kontrol et
docker-compose ps
netstat -tulpn | grep :4600
netstat -tulpn | grep :5173
```

