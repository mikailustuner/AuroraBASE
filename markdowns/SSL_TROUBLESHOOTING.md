# SSL Sertifika Sorun Giderme

## 🔴 Hata: SSL_ERROR_UNRECOGNIZED_NAME_ALERT

Bu hata, Traefik'in domain için sertifika bulamadığı veya sertifika dosyalarının erişilemediği anlamına gelir.

## 🔍 Adım 1: Sertifika Dosyalarını Kontrol Et

Sunucuda şu komutları çalıştır:

```bash
# Sertifika dosyalarının var olduğunu kontrol et
sudo ls -la /etc/letsencrypt/live/udkdigital.cloud/

# Çıktı şöyle olmalı:
# fullchain.pem
# privkey.pem
# cert.pem
# chain.pem
```

**Eğer dosyalar yoksa:** Sertifika alınmamış demektir. Aşağıdaki "Sertifika Alma" bölümüne bak.

## 🔍 Adım 2: Traefik Container İçinde Sertifikaları Kontrol Et

```bash
# Traefik container'ına gir
docker-compose exec traefik sh

# Container içinde sertifika dosyalarını kontrol et
ls -la /certs/

# Çıktı şöyle olmalı:
# fullchain.pem
# privkey.pem
```

**Eğer dosyalar yoksa:** Volume mount çalışmıyor demektir.

## 🔍 Adım 3: Traefik Loglarını Kontrol Et

```bash
# Traefik loglarını kontrol et
docker-compose logs traefik | grep -i cert
docker-compose logs traefik | grep -i error
docker-compose logs traefik | grep -i tls
```

## ✅ Çözüm 1: Sertifika Dosyaları Yoksa - Sertifika Al

```bash
# 1. Traefik'i durdur (port 80'i kullanıyor)
docker-compose stop traefik

# 2. Nginx'i de durdur (eğer çalışıyorsa)
sudo systemctl stop nginx

# 3. Port 80'in boş olduğunu kontrol et
sudo ss -tulnp | grep :80

# 4. Sertifika al
sudo certbot certonly --standalone \
  -d udkdigital.cloud \
  -d www.udkdigital.cloud \
  -d api.udkdigital.cloud \
  -d console.udkdigital.cloud \
  -d monitor.udkdigital.cloud

# 5. Sertifika dosyalarını kontrol et
sudo ls -la /etc/letsencrypt/live/udkdigital.cloud/

# 6. Traefik'i yeniden başlat
docker-compose up -d traefik
```

## ✅ Çözüm 2: Volume Mount Sorunu

Eğer sertifika dosyaları sunucuda var ama container içinde yoksa:

```bash
# 1. docker-compose.yml'de volume mount'u kontrol et
# Şu satır olmalı:
# - /etc/letsencrypt/live/udkdigital.cloud:/certs:ro

# 2. Traefik'i yeniden başlat
docker-compose restart traefik

# 3. Container içinde kontrol et
docker-compose exec traefik ls -la /certs/
```

## ✅ Çözüm 3: Sertifika Domain Eşleşmiyor

Eğer sertifika farklı bir domain için alınmışsa:

```bash
# 1. Sertifika detaylarını kontrol et
sudo openssl x509 -in /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem -text -noout | grep -A 1 "Subject Alternative Name"

# 2. Eğer domain eşleşmiyorsa, yeni sertifika al
sudo certbot certonly --standalone -d udkdigital.cloud -d www.udkdigital.cloud -d api.udkdigital.cloud
```

## ✅ Çözüm 4: Traefik Otomatik Let's Encrypt'e Geç (Önerilen)

Manuel sertifika yerine Traefik'in otomatik Let's Encrypt özelliğini kullan:

### 1. traefik.yml'i güncelle

`infra/traefik/traefik.yml` dosyasında `certificatesResolvers` bölümünü aktif et:

```yaml
certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@udkdigital.cloud
      storage: /letsencrypt/acme.json
      httpChallenge:
        entryPoint: web
```

### 2. dynamic.yml'i güncelle

`infra/traefik/dynamic.yml` dosyasından TLS stores bölümünü kaldır ve router'larda `certResolver` kullan:

```yaml
# TLS stores bölümünü kaldır veya yorum satırı yap
# tls:
#   stores:
#     default:
#       defaultCertificate:
#         certFile: /certs/fullchain.pem
#         keyFile: /certs/privkey.pem

http:
  routers:
    root-domain:
      rule: "Host(`udkdigital.cloud`)"
      entryPoints: ["websecure"]
      service: aurora-console
      tls:
        certResolver: letsencrypt  # Manuel sertifika yerine
      middlewares: ["default-headers","compress"]
```

### 3. docker-compose.yml'den manuel sertifika volume'unu kaldır

```yaml
volumes:
  - /var/run/docker.sock:/var/run/docker.sock
  - ./infra/traefik/traefik.yml:/traefik.yml:ro
  - ./infra/traefik/dynamic.yml:/etc/traefik/dynamic.yml:ro
  - ./infra/traefik/dynamic-project-routing.yml:/etc/traefik/dynamic-project-routing.yml:ro
  - traefik-acme:/letsencrypt
  # Manuel sertifika satırını kaldır:
  # - /etc/letsencrypt/live/udkdigital.cloud:/certs:ro
```

### 4. Traefik'i yeniden başlat

```bash
docker-compose up -d --force-recreate traefik
docker-compose logs -f traefik
```

İlk sertifika alımı 1-2 dakika sürebilir. Loglarda şunu görmelisin:
```
time="..." level=info msg="Certificate obtained for domain [udkdigital.cloud]"
```

## 🔍 Adım 4: DNS Kontrolü

```bash
# DNS'in doğru olduğundan emin ol
dig udkdigital.cloud
nslookup udkdigital.cloud

# Çıktı sunucu IP'ni göstermeli
```

## 🔍 Adım 5: Port Kontrolü

```bash
# Port 80 ve 443'in açık olduğundan emin ol
sudo ss -tulnp | grep -E ':(80|443)'

# Firewall kontrolü
sudo ufw status
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
```

## 📝 Hızlı Test

```bash
# 1. Traefik loglarını izle
docker-compose logs -f traefik

# 2. Başka bir terminal'de test et
curl -I https://udkdigital.cloud

# 3. Sertifika detaylarını kontrol et
openssl s_client -connect udkdigital.cloud:443 -servername udkdigital.cloud < /dev/null 2>/dev/null | openssl x509 -noout -text | grep -A 1 "Subject Alternative Name"
```

## 🎯 En Hızlı Çözüm (Önerilen)

Traefik'in otomatik Let's Encrypt özelliğini kullan - bu en kolay ve güvenilir yöntem:

1. `traefik.yml`'de `certificatesResolvers`'ı aktif et
2. `dynamic.yml`'de tüm router'larda `certResolver: letsencrypt` kullan
3. `docker-compose.yml`'den manuel sertifika volume'unu kaldır
4. Traefik'i yeniden başlat

Bu şekilde Traefik otomatik olarak sertifikaları alır ve yeniler!

