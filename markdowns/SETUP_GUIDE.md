# AuroraStack Kurulum ve Test Rehberi

## 📋 Ön Gereksinimler

- Ubuntu/Debian sunucu (veya Linux)
- Docker ve Docker Compose kurulu
- Domain DNS ayarları yapılmış (udkdigital.cloud)
- Port 80 ve 443 açık

## 🚀 Adım 1: Sunucuya Bağlan ve Dosyaları Aktar

### 1.1 Sunucuya SSH ile bağlan
```bash
ssh kullanıcı@sunucu-ip
```

### 1.2 Proje klasörü oluştur
```bash
mkdir -p ~/aurora
cd ~/aurora
```

### 1.3 Dosyaları sunucuya aktar

**Seçenek A: Git ile (önerilen)**
```bash
git clone <repo-url> .
```

**Seçenek B: SCP ile**
```bash
# Lokal bilgisayarından
scp -r . kullanıcı@sunucu-ip:~/aurora/
```

**Seçenek C: ZIP ile**
```bash
# Lokal bilgisayarından ZIP oluştur, sonra sunucuda:
unzip aurora.zip
```

## 🔧 Adım 2: Docker ve Docker Compose Kontrolü

### 2.1 Docker kurulu mu kontrol et
```bash
docker --version
docker compose version
```

### 2.2 Eğer yoksa Docker kur
```bash
# Ubuntu/Debian için
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker
```

## 📝 Adım 3: .env Dosyası Oluştur

### 3.1 .env dosyası oluştur
```bash
cd ~/aurora
nano .env
```

### 3.2 İçeriği yapıştır (şifrelerini değiştir!)
```env
# Domain Configuration
DOMAIN_BASE=udkdigital.cloud
CONTROL_PLANE_DOMAIN=udkdigital.cloud
TRAEFIK_ACME_EMAIL=admin@udkdigital.cloud

# PostgreSQL Configuration
POSTGRES_USER=aurora
POSTGRES_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
POSTGRES_DB=aurora-core

# MinIO Configuration
MINIO_ROOT_USER=aurora
MINIO_ROOT_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY="D*oumvRtM%Su#b7AMgBSk#7#"

# DATABASE_URL - URL encode edilmiş şifre ile
# Şifren: D*oumvRtM%Su#b7AMgBSk#7#
# URL Encoded: D%2AoumvRtM%25Su%23b7AMgBSk%237%23
DATABASE_URL=postgresql://aurora:D%2AoumvRtM%25Su%23b7AMgBSk%237%23@postgres:5432/aurora-core
```

**Ctrl+X, Y, Enter** ile kaydet.

## 🔒 Adım 4: Nginx Kontrolü (Eğer varsa)

### 4.1 Nginx çalışıyor mu kontrol et
```bash
sudo systemctl status nginx
```

### 4.2 Eğer çalışıyorsa, durdur (port çakışması olmasın)
```bash
sudo systemctl stop nginx
sudo systemctl disable nginx
```

**VEYA** Nginx'i Traefik'in önüne reverse proxy olarak koy (DNS_SETUP.md'ye bak).

## 🏗️ Adım 5: Servisleri Başlat

### 5.1 Docker Compose ile build ve start
```bash
cd ~/aurora
docker compose build
docker compose up -d
```

### 5.2 Logları kontrol et
```bash
# Tüm servislerin logları
docker compose logs -f

# Sadece aurora-core logları
docker compose logs -f aurora-core

# Sadece traefik logları
docker compose logs -f traefik
```

### 5.3 Servislerin durumunu kontrol et
```bash
docker compose ps
```

Tüm servislerin **Up** durumunda olması gerekiyor.

## 🗄️ Adım 6: Veritabanı Migration

### 6.1 Prisma migration çalıştır
```bash
docker compose exec aurora-core npm run prisma:migrate
```

### 6.2 Prisma client generate
```bash
docker compose exec aurora-core npm run prisma:generate
```

## 🌐 Adım 7: DNS Ayarlarını Kontrol Et

Domain sağlayıcında (Namecheap, GoDaddy, Cloudflare vb.) şu DNS kayıtlarının olduğundan emin ol:

```
A Record: core.udkdigital.cloud → Sunucu IP
A Record: monitor.udkdigital.cloud → Sunucu IP
A Record: *.apps.udkdigital.cloud → Sunucu IP (wildcard)
```

DNS yayılımı 5-60 dakika sürebilir. Kontrol et:
```bash
nslookup core.udkdigital.cloud
```

## ✅ Adım 8: Test Etme

### 8.1 Health Check
```bash
# Sunucudan test
curl http://localhost:4600/health

# Veya tarayıcıdan
# http://sunucu-ip:4600/health
```

### 8.2 Control Plane API Test
```bash
# Sunucudan
curl https://core.udkdigital.cloud/health

# Veya tarayıcıdan
# https://core.udkdigital.cloud/health
```

### 8.3 Traefik Dashboard
Tarayıcıdan aç:
```
https://monitor.udkdigital.cloud/traefik
```

## 🎨 Adım 9: Console (Arayüz) Erişimi

### 9.1 Console build kontrolü
```bash
docker compose logs aurora-console
```

### 9.2 Console'a erişim

**Seçenek A: Traefik üzerinden (DNS ayarı gerekir)**
- `console.udkdigital.cloud` için DNS kaydı ekle
- Traefik routing ekle (gerekirse)

**Seçenek B: Port forwarding ile (geliştirme için)**
```bash
# docker-compose.yml'de port ekle (geçici)
# aurora-console servisine:
ports:
  - "5173:5173"
```

Sonra tarayıcıdan: `http://sunucu-ip:5173`

### 9.3 Console için Traefik routing ekle (opsiyonel)

`infra/traefik/dynamic.yml` dosyasına ekle:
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
          - url: "http://aurora-console:5173"
```

## 📊 Adım 10: İlk Proje Oluşturma

### 10.1 API ile proje oluştur
```bash
curl -X POST https://core.udkdigital.cloud/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Project",
    "slug": "test-project",
    "description": "İlk test projesi"
  }'
```

### 10.2 Proje listesini getir
```bash
curl https://core.udkdigital.cloud/projects
```

### 10.3 Proje config'ini getir
```bash
# Önce project ID'yi al (yukarıdaki response'dan)
curl https://core.udkdigital.cloud/projects/{project-id}/config
```

## 🔍 Adım 11: Sorun Giderme

### 11.1 Servisler çalışmıyor
```bash
# Logları kontrol et
docker compose logs

# Servisleri yeniden başlat
docker compose restart

# Tamamen temiz başlat
docker compose down
docker compose up -d
```

### 11.2 Veritabanı bağlantı hatası
```bash
# PostgreSQL logları
docker compose logs postgres

# PostgreSQL'e bağlan
docker compose exec postgres psql -U aurora -d aurora-core
```

### 11.3 Port çakışması
```bash
# Port kullanımını kontrol et
sudo netstat -tulpn | grep :80
sudo netstat -tulpn | grep :443

# Nginx'i durdur
sudo systemctl stop nginx
```

### 11.4 SSL sertifikası oluşmuyor
```bash
# Traefik logları
docker compose logs traefik | grep acme

# Let's Encrypt volume'u kontrol et
docker volume inspect aurora_traefik-acme
```

## 📱 Adım 12: Console (Arayüz) Kurulumu

### 12.1 Console build
Console otomatik build olmalı, ama manuel build gerekirse:
```bash
cd ~/aurora/apps/aurora-console
docker compose build aurora-console
docker compose up -d aurora-console
```

### 12.2 Console erişimi için port aç (geçici)
`docker-compose.yml` dosyasında `aurora-console` servisine ekle:
```yaml
aurora-console:
  ports:
    - "5173:5173"
```

Sonra:
```bash
docker compose up -d aurora-console
```

Tarayıcıdan: `http://sunucu-ip:5173`

## 🎯 Hızlı Test Komutları

```bash
# Tüm servislerin durumu
docker compose ps

# Health check
curl http://localhost:4600/health

# Proje listesi
curl https://core.udkdigital.cloud/projects

# Logları izle
docker compose logs -f

# Servisleri durdur
docker compose down

# Servisleri başlat
docker compose up -d
```

## 📚 Sonraki Adımlar

1. ✅ DNS ayarlarını yap
2. ✅ SSL sertifikalarının oluşmasını bekle (5-10 dakika)
3. ✅ İlk projeyi oluştur
4. ✅ Console'dan projeleri yönet
5. ✅ Production için şifreleri değiştir

## 🆘 Yardım

Sorun yaşarsan:
1. Logları kontrol et: `docker compose logs`
2. Servis durumunu kontrol et: `docker compose ps`
3. DNS ayarlarını kontrol et: `nslookup core.udkdigital.cloud`
4. Firewall'u kontrol et: `sudo ufw status`

