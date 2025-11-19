# Hızlı Başlangıç - Backend Çalışmıyor

## ERR_CONNECTION_REFUSED Hatası

Bu hata backend'in çalışmadığını gösterir. Adım adım kontrol edelim:

### 1. Container Durumunu Kontrol Et

```bash
docker compose ps
```

Eğer `aurora-core` **Exit** durumundaysa, logları kontrol et:

```bash
docker compose logs aurora-core
```

### 2. Backend'i Başlat

```bash
# Tüm servisleri başlat
docker compose up -d

# Sadece backend'i başlat
docker compose up -d aurora-core

# Logları izle
docker compose logs -f aurora-core
```

### 3. Backend Çalışıyor mu Test Et

```bash
# Health check
curl http://localhost:4600/health

# Login endpoint test
curl -X POST http://localhost:4600/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"aurora","password":"change_me_postgres"}'
```

### 4. Yaygın Sorunlar ve Çözümler

#### Sorun: Backend Build Hatası

```bash
# Build loglarını kontrol et
docker compose build aurora-core

# Cache olmadan rebuild
docker compose build --no-cache aurora-core
```

#### Sorun: Database Bağlantı Hatası

```bash
# PostgreSQL çalışıyor mu?
docker compose ps postgres

# PostgreSQL logları
docker compose logs postgres

# Database'e bağlan
docker compose exec postgres psql -U aurora -d aurora-core
```

#### Sorun: Prisma Migration Eksik

```bash
# Migration çalıştır
docker compose exec aurora-core npm run prisma:migrate

# Prisma client generate
docker compose exec aurora-core npm run prisma:generate
```

#### Sorun: Environment Variables Eksik

`.env` dosyasında şunlar olmalı:

```env
POSTGRES_USER=aurora
POSTGRES_PASSWORD=change_me_postgres
POSTGRES_DB=aurora-core
JWT_SECRET=your-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here
```

### 5. Temiz Başlangıç

Eğer hiçbir şey işe yaramazsa:

```bash
# Tüm servisleri durdur
docker compose down

# Volume'ları temizle (DİKKAT: Veriler silinir!)
docker compose down -v

# Yeniden build ve start
docker compose build
docker compose up -d

# Logları izle
docker compose logs -f
```

### 6. Debug Modu

Backend'i debug modunda çalıştır:

```bash
# Container'a gir
docker compose exec aurora-core sh

# Container içinde
cd /app
npm run start:dev
```

### 7. Port Çakışması

Port 4600 başka bir servis tarafından kullanılıyor olabilir:

```bash
# Linux/Mac
sudo lsof -i :4600
sudo kill -9 <PID>

# Windows
netstat -ano | findstr :4600
taskkill /PID <PID> /F
```

