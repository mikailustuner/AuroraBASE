# 🚀 Aurora Stack - Sıfırdan Kurulum Rehberi

Bu rehber, Aurora Stack'i sunucuya sıfırdan kurmak için adım adım talimatlar içerir.

## 📋 Ön Gereksinimler

- **İşletim Sistemi**: Ubuntu 20.04+ / Debian 11+ (veya diğer Linux dağıtımları)
- **RAM**: Minimum 4GB (önerilen: 8GB+)
- **Disk**: Minimum 20GB boş alan
- **Ağ**: Port 80, 443, 4600-4605 açık olmalı
- **Domain**: DNS ayarları yapılmış bir domain (SSL için)

## 🔧 Adım 1: Sunucu Hazırlığı

### 1.1 Sunucuya Bağlan
```bash
ssh kullanıcı@sunucu-ip
```

### 1.2 Sistem Güncellemesi
```bash
sudo apt update && sudo apt upgrade -y
```

### 1.3 Gerekli Paketleri Kur
```bash
sudo apt install -y curl wget git nano ufw
```

## 🐳 Adım 2: Docker ve Docker Compose Kurulumu

### 2.1 Docker Kurulumu
```bash
# Docker'ı kur
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Kullanıcıyı docker grubuna ekle
sudo usermod -aG docker $USER

# Yeni grup ayarlarını aktif et
newgrp docker

# Docker versiyonunu kontrol et
docker --version
```

### 2.2 Docker Compose Kurulumu
```bash
# Docker Compose'u kur
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose

# Çalıştırılabilir yap
sudo chmod +x /usr/local/bin/docker-compose

# Versiyon kontrolü
docker compose version
```

## 🔥 Adım 3: Firewall Ayarları

### 3.1 UFW Firewall Kurulumu
```bash
# UFW'yi aktif et
sudo ufw enable

# SSH'ı aç (önemli! Kapatmayın)
sudo ufw allow 22/tcp

# HTTP ve HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Aurora servis portları (opsiyonel, sadece geliştirme için)
sudo ufw allow 4600:4605/tcp

# Durumu kontrol et
sudo ufw status
```

## 📁 Adım 4: Proje Dosyalarını Sunucuya Aktar

### 4.1 Proje Klasörü Oluştur
```bash
mkdir -p ~/aurora
cd ~/aurora
```

### 4.2 Dosyaları Aktar

**Seçenek A: Git ile (Önerilen)**
```bash
git clone <repo-url> .
```

**Seçenek B: SCP ile (Lokal bilgisayarından)**
```bash
# Lokal bilgisayarından çalıştır
scp -r . kullanıcı@sunucu-ip:~/aurora/
```

**Seçenek C: ZIP ile**
```bash
# Lokal bilgisayarından ZIP oluştur
zip -r aurora.zip . -x "node_modules/*" ".git/*" "*.log"

# Sunucuya aktar
scp aurora.zip kullanıcı@sunucu-ip:~/

# Sunucuda aç
cd ~/aurora
unzip ~/aurora.zip
```

## ⚙️ Adım 5: .env Dosyası Oluştur

### 5.1 .env Dosyasını Oluştur
```bash
cd ~/aurora
cp .env.example .env
nano .env
```

### 5.2 Gerekli Değerleri Doldur

**ÖNEMLİ**: Aşağıdaki değerleri mutlaka değiştirin:

1. **Domain Ayarları**:
   ```env
   DOMAIN_BASE=example.com
   CONTROL_PLANE_DOMAIN=example.com
   TRAEFIK_ACME_EMAIL=admin@example.com
   ```

2. **PostgreSQL Şifresi** (Güçlü bir şifre kullanın):
   ```env
   POSTGRES_PASSWORD="GüçlüŞifre123!@#"
   ```
   **Not**: Özel karakterler varsa tırnak içine alın!

3. **JWT Secret'ları** (Güvenlik için çok önemli):
   ```bash
   # Terminal'de rastgele secret oluştur
   openssl rand -base64 32
   ```
   Sonucu `.env` dosyasına yapıştır:
   ```env
   JWT_SECRET=<oluşturulan-secret>
   JWT_REFRESH_SECRET=<başka-bir-secret>
   ```

4. **MinIO Şifreleri**:
   ```env
   MINIO_ROOT_PASSWORD="GüçlüŞifre123!@#"
   MINIO_SECRET_KEY="GüçlüŞifre123!@#"
   ```

### 5.3 .env Dosyası Örneği
```env
# Domain
DOMAIN_BASE=example.com
CONTROL_PLANE_DOMAIN=example.com
TRAEFIK_ACME_EMAIL=admin@example.com

# PostgreSQL
POSTGRES_USER=aurora
POSTGRES_PASSWORD="GüçlüŞifre123!@#"
POSTGRES_DB=aurora-core

# JWT
JWT_SECRET=your-32-char-secret-here-from-openssl
JWT_REFRESH_SECRET=your-32-char-refresh-secret-here

# MinIO
MINIO_ROOT_USER=aurora
MINIO_ROOT_PASSWORD="GüçlüŞifre123!@#"
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY="GüçlüŞifre123!@#"

# Environment
NODE_ENV=production
```

**Ctrl+X, Y, Enter** ile kaydedin.

## 🌐 Adım 6: DNS Ayarları

Domain'inizin DNS ayarlarını yapın:

```
A Record:  @ -> sunucu-ip
A Record:  api -> sunucu-ip
A Record:  console -> sunucu-ip
```

**Örnek**:
- `example.com` -> `123.45.67.89`
- `api.example.com` -> `123.45.67.89`
- `console.example.com` -> `123.45.67.89`

DNS değişikliklerinin yayılması 5-60 dakika sürebilir.

## 🚀 Adım 7: Servisleri Başlat

### 7.1 İlk Başlatma
```bash
cd ~/aurora

# Tüm servisleri başlat
docker compose up -d

# Logları izle
docker compose logs -f
```

### 7.2 Servis Durumunu Kontrol Et
```bash
# Tüm servislerin durumunu gör
docker compose ps

# Belirli bir servisin loglarını gör
docker compose logs aurora-control-plane
docker compose logs aurora-auth
```

## 🗄️ Adım 8: Database Migration

### 8.1 Migration Çalıştır
```bash
# Migration script'i kullan
./run-migration.sh

# Veya manuel olarak
docker compose exec aurora-control-plane npm run prisma:migrate
docker compose exec aurora-control-plane npm run prisma:generate
```

### 8.2 Admin Kullanıcı Oluştur (İlk Kurulum)
```bash
# Admin kullanıcı oluştur (eğer migration'da yoksa)
docker compose exec aurora-control-plane npm run prisma:studio
# Prisma Studio açılacak, oradan admin kullanıcı oluşturabilirsiniz
```

## ✅ Adım 9: Kurulumu Doğrula

### 9.1 Health Check
```bash
# Control Plane health check
curl http://localhost:4600/health/liveness

# Auth service health check
curl http://localhost:4601/health/liveness
```

### 9.2 Web Arayüzüne Erişim
1. Tarayıcıda aç: `https://console.example.com`
2. Giriş yap:
   - **Username**: `aurora` (veya .env'deki POSTGRES_USER)
   - **Password**: `.env` dosyasındaki `POSTGRES_PASSWORD`

### 9.3 API Endpoint Test
```bash
# API endpoint'ini test et
curl https://api.example.com/health/liveness
```

## 🔧 Adım 10: Sorun Giderme

### 10.1 Logları İncele
```bash
# Tüm loglar
docker compose logs

# Belirli servis
docker compose logs aurora-control-plane
docker compose logs postgres
docker compose logs redis
```

### 10.2 Container'ları Yeniden Başlat
```bash
# Tüm servisleri yeniden başlat
docker compose restart

# Belirli bir servisi yeniden başlat
docker compose restart aurora-control-plane
```

### 10.3 Veritabanı Bağlantı Sorunu
```bash
# PostgreSQL'e bağlan
docker compose exec postgres psql -U aurora -d aurora-core

# Bağlantıyı test et
docker compose exec aurora-control-plane npm run prisma:studio
```

### 10.4 Port Çakışması
```bash
# Kullanılan portları kontrol et
sudo netstat -tulpn | grep LISTEN

# Eğer Nginx/Apache çalışıyorsa durdur
sudo systemctl stop nginx
sudo systemctl stop apache2
```

## 📊 Adım 11: Monitoring (Opsiyonel)

### 11.1 Metrics Endpoint
```bash
# Prometheus metrics
curl http://localhost:4600/metrics
```

### 11.2 Grafana Dashboard
Eğer observability stack kuruluysa:
- Grafana: `https://grafana.example.com`
- Prometheus: `https://prometheus.example.com`

## 🔄 Adım 12: Güncelleme

### 12.1 Kod Güncellemesi
```bash
cd ~/aurora

# Git'ten çek
git pull

# Servisleri yeniden build et ve başlat
docker compose build
docker compose up -d

# Migration varsa çalıştır
./run-migration.sh
```

### 12.2 Backup
```bash
# Database backup
docker compose exec postgres pg_dump -U aurora aurora-core > backup_$(date +%Y%m%d).sql

# MinIO backup (volume'u kopyala)
docker run --rm -v aurora_minio-data:/data -v $(pwd):/backup alpine tar czf /backup/minio_backup_$(date +%Y%m%d).tar.gz /data
```

## 📝 Önemli Notlar

1. **Şifreler**: Tüm şifreleri güçlü yapın ve güvenli bir yerde saklayın
2. **Backup**: Düzenli olarak backup alın
3. **Güncellemeler**: Güvenlik güncellemelerini takip edin
4. **Monitoring**: Production'da monitoring aktif edin
5. **SSL**: Let's Encrypt otomatik SSL sağlar, ancak DNS ayarlarının doğru olduğundan emin olun

## 🆘 Yardım

Sorun yaşarsanız:
1. Logları kontrol edin: `docker compose logs`
2. Health check yapın: `curl http://localhost:4600/health/liveness`
3. Container durumunu kontrol edin: `docker compose ps`

## 🎉 Başarılı Kurulum!

Kurulum tamamlandı! Artık Aurora Stack'i kullanmaya başlayabilirsiniz.

- **Console**: `https://console.example.com`
- **API**: `https://api.example.com`
- **Docs**: `https://api.example.com/docs` (Swagger)

