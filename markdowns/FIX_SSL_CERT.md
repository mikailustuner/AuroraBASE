# SSL Sertifika Hatası Düzeltme

## 🔴 Hata
```
Error while creating certificate store error="failed to load X509 key pair: tls: failed to find any PEM data in certificate input"
```

## 🔍 Sorun
Traefik sertifika dosyalarını okuyamıyor. Symlink'ler container içinde çalışmıyor olabilir.

## ✅ Çözüm Adımları

### 1. Container İçinde Dosyaları Kontrol Et

```bash
# Container'a gir
docker-compose exec traefik sh

# Sertifika dosyalarını kontrol et
ls -la /etc/letsencrypt/live/udkdigital.cloud/

# Dosyaların içeriğini kontrol et (boş olmamalı)
cat /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem | head -5
cat /etc/letsencrypt/live/udkdigital.cloud/privkey.pem | head -5

# Symlink'lerin hedefini kontrol et
readlink -f /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem
readlink -f /etc/letsencrypt/live/udkdigital.cloud/privkey.pem

# Archive dizinini kontrol et
ls -la /etc/letsencrypt/archive/udkdigital.cloud/
```

### 2. Eğer Dosyalar Boşsa veya Symlink'ler Çalışmıyorsa

**Seçenek A: Archive dizinindeki gerçek dosyaları kullan**

`infra/traefik/dynamic.yml` dosyasını güncelle:

```yaml
tls:
  stores:
    default:
      defaultCertificate:
        certFile: /etc/letsencrypt/archive/udkdigital.cloud/fullchain1.pem
        keyFile: /etc/letsencrypt/archive/udkdigital.cloud/privkey1.pem
```

**Seçenek B: Sunucuda dosyaları kontrol et ve container'a kopyala**

```bash
# Sunucuda dosyaları kontrol et
sudo ls -la /etc/letsencrypt/live/udkdigital.cloud/
sudo cat /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem | head -5

# Eğer sunucuda dosyalar varsa, container içinde de olmalı
# Eğer yoksa, sertifika alınmamış demektir
```

### 3. Eğer Sertifika Dosyaları Yoksa - Yeni Sertifika Al

```bash
# Traefik'i durdur
docker-compose stop traefik

# Nginx'i durdur (eğer çalışıyorsa)
sudo systemctl stop nginx

# Port 80'in boş olduğunu kontrol et
sudo ss -tulnp | grep :80

# Sertifika al
sudo certbot certonly --standalone \
  -d udkdigital.cloud \
  -d www.udkdigital.cloud \
  -d api.udkdigital.cloud \
  -d console.udkdigital.cloud \
  -d monitor.udkdigital.cloud

# Sertifika dosyalarını kontrol et
sudo ls -la /etc/letsencrypt/live/udkdigital.cloud/
sudo cat /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem | head -5

# Traefik'i yeniden başlat
docker-compose up -d traefik
```

### 4. Traefik'i Yeniden Başlat ve Test Et

```bash
# Traefik'i yeniden başlat
docker-compose restart traefik

# Logları kontrol et
docker-compose logs -f traefik

# Test et
curl -I https://udkdigital.cloud
```

## 🎯 Hızlı Test Script'i

```bash
# Container içinde sertifika dosyalarını test et
docker-compose exec traefik sh -c "
  echo '=== fullchain.pem ==='
  head -5 /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem
  echo ''
  echo '=== privkey.pem ==='
  head -5 /etc/letsencrypt/live/udkdigital.cloud/privkey.pem
  echo ''
  echo '=== Symlink hedefleri ==='
  readlink -f /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem
  readlink -f /etc/letsencrypt/live/udkdigital.cloud/privkey.pem
"
```

## 📝 Notlar

- Symlink'ler container içinde çalışmıyorsa, archive dizinindeki gerçek dosyaları kullan
- Dosyalar boşsa, sertifika alınmamış veya yenilenmemiş demektir
- Traefik'in dosyaları okuma izni olduğundan emin ol (read-only mount yeterli)

