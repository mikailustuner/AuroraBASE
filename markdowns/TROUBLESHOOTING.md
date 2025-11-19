# Sorun Giderme Rehberi

## Servisler Exit Durumunda

### 1. Logları Kontrol Et

```bash
# Tüm servislerin logları
docker compose logs

# Belirli bir servisin logları
docker compose logs postgres
docker compose logs aurora-core

# Son 100 satır log
docker compose logs --tail=100 aurora-core
```

### 2. PostgreSQL Exit 2 Hatası

**Olası Nedenler:**
- Init script hatası
- Volume izin sorunu
- Database başlatma hatası

**Çözüm:**
```bash
# PostgreSQL loglarını kontrol et
docker compose logs postgres

# Volume'u temizle (DİKKAT: Tüm veriler silinir!)
docker compose down -v
docker volume rm cloud_postgres-data

# Tekrar başlat
docker compose up -d postgres

# Logları izle
docker compose logs -f postgres
```

### 3. Aurora-Core Exit 1 Hatası

**Olası Nedenler:**
- Build hatası
- Runtime hatası
- Database bağlantı hatası
- Missing dependencies

**Çözüm:**
```bash
# Build loglarını kontrol et
docker compose build aurora-core

# Runtime loglarını kontrol et
docker compose logs aurora-core

# Container'a bağlan ve kontrol et
docker compose exec aurora-core sh
# Container içinde:
# ls -la /app/dist
# node --version
# npm --version
```

### 4. Database Bağlantı Hatası

**Kontrol:**
```bash
# PostgreSQL'in çalıştığını kontrol et
docker compose ps postgres

# PostgreSQL'e bağlan
docker compose exec postgres psql -U aurora -d aurora-core

# DATABASE_URL'i kontrol et
docker compose exec aurora-core env | grep DATABASE_URL
```

### 5. Prisma Migration Hatası

```bash
# Migration çalıştır
docker compose exec aurora-core npm run prisma:migrate

# Prisma client generate
docker compose exec aurora-core npm run prisma:generate

# Servisi yeniden başlat
docker compose restart aurora-core
```

### 6. Tüm Servisleri Temiz Başlat

```bash
# Tüm servisleri durdur
docker compose down

# Volume'ları temizle (DİKKAT: Veriler silinir!)
docker compose down -v

# Tekrar build ve start
docker compose build
docker compose up -d

# Logları izle
docker compose logs -f
```

### 7. Sık Karşılaşılan Hatalar

#### "Cannot connect to database"
- PostgreSQL'in başladığından emin ol
- Healthcheck'in geçtiğini kontrol et: `docker compose ps`
- DATABASE_URL'in doğru olduğunu kontrol et

#### "Module not found"
- `node_modules` eksik olabilir
- Build'i tekrar yap: `docker compose build --no-cache`

#### "Port already in use"
- Port kullanımını kontrol et: `sudo netstat -tulpn | grep :4600`
- Nginx/Apache'i durdur

#### "Permission denied" (PostgreSQL Init Scripts)

**Hata:**
```
ls: cannot open directory '/docker-entrypoint-initdb.d/': Permission denied
```

**Çözüm:**
```bash
# Init script dizinine git
cd infra/postgres/init

# Dosya izinlerini düzelt (okunabilir olmalı)
chmod 644 *.sql

# Dizin izinlerini düzelt (okunabilir ve executable olmalı)
chmod 755 .

# Eğer hala sorun varsa, tüm dosyaları kontrol et
ls -la

# Docker'ın okuyabileceği şekilde izinleri ayarla
sudo chown -R $USER:$USER .
chmod -R 755 .
chmod 644 *.sql

# Volume'u temizle ve yeniden başlat
docker compose down -v
docker compose up -d postgres
```

**Alternatif Çözüm (Windows/WSL):**
```bash
# WSL'de çalışıyorsan
wsl -d <distro> -e bash -c "cd /mnt/c/path/to/Cloud && chmod -R 755 infra/postgres/init && chmod 644 infra/postgres/init/*.sql"
```

### 8. Debug Modu

```bash
# Aurora-core'u debug modunda çalıştır
docker compose run --rm aurora-core sh
# Container içinde:
# npm run start:dev
```

### 9. Servis Durumunu Kontrol

```bash
# Tüm servislerin durumu
docker compose ps

# Sağlık durumları
docker compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
```

### 10. Logları Dosyaya Kaydet

```bash
# Logları dosyaya kaydet
docker compose logs > logs.txt 2>&1

# Belirli bir servisin loglarını kaydet
docker compose logs aurora-core > aurora-core-logs.txt 2>&1
```

