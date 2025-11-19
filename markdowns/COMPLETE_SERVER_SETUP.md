# 🚀 Sıfırdan Sunucu Kurulum Rehberi - AuroraStack

Bu rehber, sıfırdan bir sunucuya AuroraStack kurulumunu adım adım anlatır.

## 📋 Gereksinimler

- Ubuntu 20.04/22.04 veya Debian 11/12 sunucu
- Root veya sudo yetkisi
- Domain adı (udkdigital.cloud)
- Domain'in DNS ayarlarına erişim

---

## 🔧 ADIM 1: Sunucuya Bağlan ve Güncelle

### 1.1 SSH ile Bağlan
```bash
ssh root@sunucu-ip
# veya
ssh kullanıcı@sunucu-ip
```

### 1.2 Sistemi Güncelle
```bash
# Ubuntu için
sudo apt update && sudo apt upgrade -y

# Debian için
sudo apt-get update && sudo apt-get upgrade -y
```

### 1.3 Temel Paketleri Kur
```bash
sudo apt install -y curl wget git nano ufw
```

---

## 🐳 ADIM 2: Docker ve Docker Compose Kurulumu

### 2.1 Docker Kurulumu
```bash
# Docker'ın resmi kurulum scriptini çalıştır
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Docker servisini başlat
sudo systemctl start docker
sudo systemctl enable docker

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

### 2.3 Kullanıcıyı Docker Grubuna Ekle
```bash
# Mevcut kullanıcıyı docker grubuna ekle
sudo usermod -aG docker $USER

# Yeni grup ayarlarını aktif et
newgrp docker

# Test et
docker ps
```

---

## 🔥 ADIM 3: Firewall Ayarları

### 3.1 UFW (Firewall) Kurulumu ve Ayarları
```bash
# UFW'yi aktif et
sudo ufw enable

# SSH portunu aç (önemli! Kapatma)
sudo ufw allow 22/tcp

# HTTP ve HTTPS portlarını aç
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Console için port (opsiyonel, geliştirme için)
sudo ufw allow 5173/tcp

# Durumu kontrol et
sudo ufw status
```

### 3.2 Port Kontrolü
```bash
# Kullanılan portları kontrol et
sudo netstat -tulpn | grep LISTEN

# Eğer Nginx veya Apache çalışıyorsa durdur
sudo systemctl stop nginx
sudo systemctl stop apache2
sudo systemctl disable nginx
sudo systemctl disable apache2
```

---

## 📁 ADIM 4: Proje Dosyalarını Sunucuya Aktar

### 4.1 Proje Klasörü Oluştur
```bash
mkdir -p ~/aurora
cd ~/aurora
```

### 4.2 Dosyaları Aktar (3 Seçenek)

**Seçenek A: Git ile (Önerilen)**
```bash
# Eğer Git repo'n varsa
git clone <repo-url> .

# Veya mevcut repo'yu pull et
git pull
```

**Seçenek B: SCP ile (Lokal bilgisayarından)**
```bash
# Lokal bilgisayarından çalıştır
scp -r . kullanıcı@sunucu-ip:~/aurora/
```

**Seçenek C: ZIP ile**
```bash
# Lokal bilgisayarından ZIP oluştur
zip -r aurora.zip . -x "node_modules/*" ".git/*"

# Sunucuya aktar
scp aurora.zip kullanıcı@sunucu-ip:~/

# Sunucuda aç
cd ~/aurora
unzip ~/aurora.zip
```

---

## ⚙️ ADIM 5: .env Dosyası Oluştur

### 5.1 .env Dosyası Oluştur
```bash
cd ~/aurora
nano .env
```

### 5.2 İçeriği Yapıştır (Şifrelerini Değiştir!)
```env
# ============================================
# DOMAIN CONFIGURATION
# ============================================
DOMAIN_BASE=udkdigital.cloud
CONTROL_PLANE_DOMAIN=udkdigital.cloud
TRAEFIK_ACME_EMAIL=admin@udkdigital.cloud

# ============================================
# POSTGRESQL DATABASE
# ============================================
# ÖNEMLİ: Bu bilgiler hem database hem de LOGIN için kullanılır!
# Console'a giriş yaparken bu username ve password'u kullanacaksınız
POSTGRES_USER=aurora
POSTGRES_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
POSTGRES_DB=aurora-core

# ============================================
# JWT AUTHENTICATION
# ============================================
# Güvenlik için mutlaka değiştirin! Rastgele uzun stringler kullanın
# Bu anahtarlar JWT token'ları imzalamak için kullanılır
# Örnek: openssl rand -base64 32 komutu ile oluşturabilirsiniz
JWT_SECRET=your-super-secret-jwt-key-change-this-to-random-string-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-to-random-string-min-32-chars

# JWT Token süreleri (opsiyonel, varsayılan değerler)
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# ============================================
# MINIO STORAGE
# ============================================
MINIO_ROOT_USER=aurora
MINIO_ROOT_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY="D*oumvRtM%Su#b7AMgBSk#7#"
MINIO_USE_SSL=false

# ============================================
# NOT: DATABASE_URL otomatik oluşturulur
# ============================================
# docker-compose.yml içinde şu şekilde oluşturulur:
# DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}
# Özel karakterler otomatik olarak URL encode edilir
```

**Ctrl+X, Y, Enter** ile kaydet.

### 5.3 .env Dosyası İzinlerini Ayarla
```bash
chmod 600 .env
```

---

## 🌐 ADIM 6: DNS Ayarları

### 6.1 Domain Sağlayıcında DNS Kayıtları

Domain sağlayıcına (Namecheap, GoDaddy, Cloudflare vb.) git ve şu DNS kayıtlarını ekle:

#### A Record'lar (Sunucu IP adresini yaz)
```
Type: A
Name: @
Value: SUNUCU_IP_ADRESI
TTL: 3600 (veya Auto)

Type: A
Name: core
Value: SUNUCU_IP_ADRESI
TTL: 3600

Type: A
Name: monitor
Value: SUNUCU_IP_ADRESI
TTL: 3600

Type: A
Name: console
Value: SUNUCU_IP_ADRESI
TTL: 3600

Type: A
Name: *
Value: SUNUCU_IP_ADRESI
TTL: 3600
```

**VEYA** Wildcard kullan:
```
Type: A
Name: *.apps
Value: SUNUCU_IP_ADRESI
TTL: 3600
```

### 6.2 DNS Yayılımını Kontrol Et
```bash
# DNS kayıtlarının yayıldığını kontrol et (5-60 dakika sürebilir)
nslookup core.udkdigital.cloud
nslookup udkdigital.cloud
dig udkdigital.cloud
```

---

## 🏗️ ADIM 7: Docker Build ve Start

### 7.1 Docker Compose Build
```bash
cd ~/aurora

# Tüm servisleri build et (bu biraz zaman alabilir)
docker compose build

# Build sırasında hata olursa logları kontrol et
docker compose build --progress=plain
```

### 7.2 Servisleri Başlat
```bash
# Servisleri arka planda başlat
docker compose up -d

# Servislerin durumunu kontrol et
docker compose ps

# Tüm servislerin "Up" durumunda olması gerekiyor
```

### 7.3 Logları İzle
```bash
# Tüm servislerin logları
docker compose logs -f

# Sadece belirli bir servisin logları
docker compose logs -f aurora-core
docker compose logs -f traefik
docker compose logs -f postgres
```

---

## 🗄️ ADIM 8: Veritabanı Migration

### 8.1 Prisma Migration
```bash
# Prisma migration çalıştır
docker compose exec aurora-core npm run prisma:migrate

# Prisma client generate
docker compose exec aurora-core npm run prisma:generate

# Servisi yeniden başlat
docker compose restart aurora-core
```

### 8.2 Veritabanı Bağlantısını Test Et
```bash
# PostgreSQL'e bağlan
docker compose exec postgres psql -U aurora -d aurora-core

# Test sorgusu
SELECT 1;

# Çıkış
\q
```

---

## 🔒 ADIM 9: SSL Sertifikası (Let's Encrypt)

### 9.1 Traefik Otomatik SSL

Traefik otomatik olarak Let's Encrypt SSL sertifikası oluşturacak. İlk istek geldiğinde sertifika oluşturulur.

### 9.2 SSL Sertifikası Kontrolü
```bash
# Traefik loglarını kontrol et
docker compose logs traefik | grep -i acme
docker compose logs traefik | grep -i certificate

# Let's Encrypt volume'unu kontrol et
docker volume inspect aurora_traefik-acme

# Sertifika dosyalarını kontrol et (Traefik container içinde)
docker compose exec traefik ls -la /letsencrypt/
```

### 9.3 SSL Test
```bash
# HTTPS bağlantısını test et (5-10 dakika bekle, sertifika oluşması için)
curl -I https://core.udkdigital.cloud/health

# Tarayıcıdan test et
# https://core.udkdigital.cloud/health
```

---

## ✅ ADIM 10: Servisleri Test Et

### 10.1 Health Check (Lokal)
```bash
# Sunucudan lokal test
curl http://localhost:4600/health

# JSON response almalısın
```

### 10.2 Health Check (Domain)
```bash
# Domain üzerinden test
curl https://core.udkdigital.cloud/health

# Veya tarayıcıdan
# https://core.udkdigital.cloud/health
```

### 10.3 Traefik Dashboard
```bash
# Traefik dashboard'a erişim
# https://monitor.udkdigital.cloud/traefik
```

### 10.4 API Endpoint Test
```bash
# Proje listesi (boş olabilir)
curl https://core.udkdigital.cloud/projects

# Health check detaylı
curl https://core.udkdigital.cloud/health
```

---

## 🎨 ADIM 11: Console (Arayüz) Erişimi

### 11.1 Console Durumunu Kontrol Et
```bash
# Console loglarını kontrol et
docker compose logs aurora-console

# Console container'ının çalıştığını kontrol et
docker compose ps aurora-console
```

### 11.2 Console'a Erişim

**Seçenek A: Port üzerinden (Geliştirme)**
```bash
# Tarayıcıdan aç
http://SUNUCU_IP:5173
```

**Seçenek B: Domain üzerinden (Production)**

`infra/traefik/dynamic.yml` dosyasına console routing ekle:

```bash
nano infra/traefik/dynamic.yml
```

Şu satırları ekle:
```yaml
http:
  routers:
    aurora-console:
      rule: "Host(`console.udkdigital.cloud`)"
      entryPoints: ["websecure"]
      service: aurora-console
      tls:
        certResolver: letsencrypt
  services:
    aurora-console:
      loadBalancer:
        servers:
          - url: "http://aurora-console:80"
```

Traefik'i yeniden başlat:
```bash
docker compose restart traefik
```

Sonra tarayıcıdan: `https://console.udkdigital.cloud`

---

## 📊 ADIM 12: İlk Proje Oluşturma

### 12.1 API ile Proje Oluştur
```bash
# Proje oluştur
curl -X POST https://core.udkdigital.cloud/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Project",
    "slug": "test-project",
    "description": "İlk test projesi"
  }'

# Response'da project ID'yi al
```

### 12.2 Proje Listesini Getir
```bash
# Tüm projeleri listele
curl https://core.udkdigital.cloud/projects

# JSON formatında projeleri göreceksin
```

### 12.3 Proje Config'ini Getir
```bash
# Project ID'yi yukarıdaki response'dan al
curl https://core.udkdigital.cloud/projects/{PROJECT_ID}/config

# Proje config JSON'ını göreceksin
```

---

## 🔍 ADIM 13: Sorun Giderme

### 13.1 Servisler Çalışmıyor
```bash
# Tüm servislerin durumunu kontrol et
docker compose ps

# Çalışmayan servisleri kontrol et
docker compose ps | grep -v "Up"

# Logları kontrol et
docker compose logs [servis-adı]

# Servisleri yeniden başlat
docker compose restart

# Tamamen temiz başlat
docker compose down
docker compose up -d
```

### 13.2 Veritabanı Bağlantı Hatası
```bash
# PostgreSQL logları
docker compose logs postgres

# PostgreSQL container'ına bağlan
docker compose exec postgres psql -U aurora -d aurora-core

# Bağlantı string'ini kontrol et
docker compose exec aurora-core env | grep DATABASE_URL
```

### 13.3 Port Çakışması
```bash
# Port kullanımını kontrol et
sudo netstat -tulpn | grep :80
sudo netstat -tulpn | grep :443
sudo netstat -tulpn | grep :4600

# Eğer başka bir servis kullanıyorsa durdur
sudo systemctl stop nginx
sudo systemctl stop apache2
```

### 13.4 SSL Sertifikası Oluşmuyor
```bash
# Traefik loglarını kontrol et
docker compose logs traefik | grep -i acme
docker compose logs traefik | grep -i error

# DNS ayarlarını kontrol et
nslookup core.udkdigital.cloud

# Port 80'in açık olduğundan emin ol (Let's Encrypt için gerekli)
sudo ufw status | grep 80
```

### 13.5 Console Erişilemiyor
```bash
# Console container'ını kontrol et
docker compose ps aurora-console
docker compose logs aurora-console

# Port'u kontrol et
curl http://localhost:5173

# Console build'i kontrol et
docker compose exec aurora-console ls -la /usr/share/nginx/html
```

---

## 📝 ADIM 14: Production Ayarları

### 14.1 Şifreleri Değiştir
```bash
# .env dosyasını düzenle
nano .env

# Tüm şifreleri güçlü şifrelerle değiştir
# DATABASE_URL'deki şifreyi de URL encode et
```

### 14.2 Güvenlik Ayarları
```bash
# SSH key-only authentication (şifre yerine)
# /etc/ssh/sshd_config dosyasını düzenle
sudo nano /etc/ssh/sshd_config

# Şu satırları ekle/değiştir:
# PasswordAuthentication no
# PermitRootLogin no

# SSH'ı yeniden başlat
sudo systemctl restart sshd
```

### 14.3 Otomatik Backup (Opsiyonel)
```bash
# Backup script oluştur
nano ~/backup.sh
```

İçeriği:
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=~/backups
mkdir -p $BACKUP_DIR

# Database backup
docker compose exec -T postgres pg_dump -U aurora aurora-core > $BACKUP_DIR/db_$DATE.sql

# .env backup
cp .env $BACKUP_DIR/env_$DATE

# Eski backup'ları sil (7 günden eski)
find $BACKUP_DIR -type f -mtime +7 -delete
```

Çalıştırılabilir yap:
```bash
chmod +x ~/backup.sh

# Cron job ekle (günlük backup)
crontab -e
# Şu satırı ekle:
# 0 2 * * * /home/kullanıcı/backup.sh
```

---

## 🎯 Hızlı Komutlar Referansı

```bash
# Servisleri başlat
docker compose up -d

# Servisleri durdur
docker compose down

# Servisleri yeniden başlat
docker compose restart

# Logları izle
docker compose logs -f

# Belirli servisin logları
docker compose logs -f aurora-core

# Servis durumunu kontrol et
docker compose ps

# Container'a bağlan
docker compose exec aurora-core sh

# Veritabanı migration
docker compose exec aurora-core npm run prisma:migrate

# Health check
curl http://localhost:4600/health
curl https://core.udkdigital.cloud/health
```

---

## ✅ Kurulum Kontrol Listesi

- [ ] Sunucu güncellendi
- [ ] Docker ve Docker Compose kuruldu
- [ ] Firewall ayarları yapıldı
- [ ] Proje dosyaları aktarıldı
- [ ] .env dosyası oluşturuldu
- [ ] DNS ayarları yapıldı
- [ ] Docker build başarılı
- [ ] Servisler çalışıyor
- [ ] Veritabanı migration yapıldı
- [ ] SSL sertifikası oluştu
- [ ] Health check çalışıyor
- [ ] Console erişilebilir
- [ ] İlk proje oluşturuldu

---

## 🆘 Yardım ve Destek

Sorun yaşarsan:

1. **Logları kontrol et**: `docker compose logs`
2. **Servis durumunu kontrol et**: `docker compose ps`
3. **DNS ayarlarını kontrol et**: `nslookup core.udkdigital.cloud`
4. **Firewall'u kontrol et**: `sudo ufw status`
5. **Port kullanımını kontrol et**: `sudo netstat -tulpn`

---

## 🎉 Başarılı Kurulum!

Kurulum tamamlandı! Artık:

- ✅ Control Plane API: `https://core.udkdigital.cloud`
- ✅ Traefik Dashboard: `https://monitor.udkdigital.cloud/traefik`
- ✅ Console: `http://SUNUCU_IP:5173` veya `https://console.udkdigital.cloud`
- ✅ Proje URL'leri: `https://{project-slug}.apps.udkdigital.cloud`

Her şey hazır! 🚀

