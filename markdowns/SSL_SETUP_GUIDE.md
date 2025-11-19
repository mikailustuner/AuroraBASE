# SSL Sertifikası Kurulum Rehberi - Certbot ile Docker

Bu rehber, Certbot ile Let's Encrypt SSL sertifikası alıp Docker container'larında (Traefik) nasıl kullanacağını anlatır.

## Seçenek 1: Traefik'in Otomatik Let's Encrypt Özelliği (Önerilen) ✅

Traefik zaten otomatik SSL sertifikası alıyor! Sadece `.env` dosyasında email'i kontrol et:

```bash
# .env dosyasında
TRAEFIK_ACME_EMAIL=admin@udkdigital.cloud
```

Traefik otomatik olarak:
- Sertifikaları alır
- Yeniler (otomatik renewal)
- Container'lara bağlar

**Avantajları:**
- Otomatik yenileme
- Sıfır manuel işlem
- Docker ile entegre

---

## Seçenek 2: Certbot ile Manuel Sertifika Alma

Eğer manuel kontrol istiyorsan, aşağıdaki adımları takip et:

### 1. Certbot Kurulumu

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install certbot

# veya Docker ile
docker run -it --rm --name certbot \
  -v "/etc/letsencrypt:/etc/letsencrypt" \
  -v "/var/lib/letsencrypt:/var/lib/letsencrypt" \
  certbot/certbot certonly --standalone
```

### 2. Sertifika Alma

**ÖNEMLİ:** Sertifika alırken Traefik'i durdurman gerekir çünkü port 80'i kullanıyor:

```bash
# Traefik'i durdur
docker-compose stop traefik

# Sertifika al (standalone mod)
sudo certbot certonly --standalone -d udkdigital.cloud -d www.udkdigital.cloud -d api.udkdigital.cloud -d console.udkdigital.cloud -d monitor.udkdigital.cloud

# Veya tüm subdomain'ler için wildcard (DNS challenge gerekir)
sudo certbot certonly --manual --preferred-challenges dns -d "*.udkdigital.cloud" -d udkdigital.cloud
```

Sertifikalar şuraya kaydedilir:
```
/etc/letsencrypt/live/udkdigital.cloud/
├── fullchain.pem  (sertifika + CA)
├── privkey.pem    (private key)
├── cert.pem       (sertifika)
└── chain.pem      (CA chain)
```

### 3. Traefik'i Manuel Sertifikalarla Yapılandırma

Traefik'i manuel sertifikalarla kullanmak için `traefik.yml` dosyasını güncelle:

```yaml
# infra/traefik/traefik.yml
entryPoints:
  web:
    address: ":80"
    http:
      redirections:
        entryPoint:
          to: websecure
          scheme: https
  websecure:
    address: ":443"

# ... diğer ayarlar ...

# Manuel sertifika kullanımı için certificatesResolvers'ı kaldır
# ve dynamic.yml'de manuel sertifika tanımla
```

`dynamic.yml` dosyasını güncelle:

```yaml
# infra/traefik/dynamic.yml
tls:
  stores:
    default:
      defaultCertificate:
        certFile: /certs/fullchain.pem
        keyFile: /certs/privkey.pem

http:
  routers:
    root-domain:
      rule: "Host(`udkdigital.cloud`)"
      entryPoints: ["websecure"]
      service: aurora-console
      tls: {}  # Default sertifikayı kullan
      middlewares: ["default-headers","compress"]
    # ... diğer router'lar ...
```

### 4. Docker Compose'u Güncelle

`docker-compose.yml` dosyasında Traefik servisine sertifika volume'unu ekle:

```yaml
traefik:
  image: traefik:v3.0
  # ... diğer ayarlar ...
  volumes:
    - /var/run/docker.sock:/var/run/docker.sock
    - ./infra/traefik/traefik.yml:/traefik.yml:ro
    - ./infra/traefik/dynamic.yml:/etc/traefik/dynamic.yml:ro
    - ./infra/traefik/dynamic-project-routing.yml:/etc/traefik/dynamic-project-routing.yml:ro
    # Manuel sertifikalar için
    - /etc/letsencrypt/live/udkdigital.cloud:/certs:ro
    - /etc/letsencrypt/archive/udkdigital.cloud:/certs-archive:ro
  # ... diğer ayarlar ...
```

### 5. Sertifika Yenileme (Renewal)

Let's Encrypt sertifikaları 90 günde bir yenilenir. Otomatik yenileme için:

**A) Certbot'un otomatik renewal'ını kullan:**

```bash
# Test et
sudo certbot renew --dry-run

# Otomatik renewal zaten kurulu, kontrol et:
sudo systemctl status certbot.timer

# Manuel yenile
sudo certbot renew
```

**B) Docker container ile otomatik renewal:**

`docker-compose.yml`'e certbot-renew servisi ekle:

```yaml
certbot-renew:
  image: certbot/certbot
  volumes:
    - /etc/letsencrypt:/etc/letsencrypt
    - /var/lib/letsencrypt:/var/lib/letsencrypt
  entrypoint: "/bin/sh -c 'trap exit TERM; while :; do certbot renew; sleep 12h & wait $${!}; done;'"
```

Yenileme sonrası Traefik'i yeniden başlat:

```bash
docker-compose restart traefik
```

---

## Seçenek 3: Nginx ile Manuel Sertifika (Traefik Yerine)

Eğer Traefik yerine Nginx kullanmak istersen:

### 1. Nginx Container'ı Oluştur

`docker-compose.yml`'e ekle:

```yaml
nginx:
  image: nginx:alpine
  ports:
    - "80:80"
    - "443:443"
  volumes:
    - ./infra/nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    - ./infra/nginx/conf.d:/etc/nginx/conf.d:ro
    - /etc/letsencrypt:/etc/letsencrypt:ro
  depends_on:
    - aurora-control-plane
    - aurora-console
  networks:
    - edge
```

### 2. Nginx Yapılandırması

`infra/nginx/conf.d/default.conf`:

```nginx
server {
    listen 80;
    server_name udkdigital.cloud www.udkdigital.cloud;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name udkdigital.cloud www.udkdigital.cloud;

    ssl_certificate /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/udkdigital.cloud/privkey.pem;
    
    # SSL ayarları
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    location / {
        proxy_pass http://aurora-console:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 443 ssl http2;
    server_name api.udkdigital.cloud;

    ssl_certificate /etc/letsencrypt/live/udkdigital.cloud/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/udkdigital.cloud/privkey.pem;

    location / {
        proxy_pass http://aurora-control-plane:4600;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## Önerilen Yaklaşım

**Traefik'in otomatik Let's Encrypt özelliğini kullan!** Çünkü:

1. ✅ Otomatik sertifika alma ve yenileme
2. ✅ Docker ile tam entegrasyon
3. ✅ Sıfır manuel işlem
4. ✅ Wildcard sertifikalar için DNS challenge desteği

Sadece `.env` dosyasında email'i doğru ayarla ve Traefik otomatik olarak hallediyor.

---

## Troubleshooting

### Sertifika alınamıyor

```bash
# Port 80'in açık olduğundan emin ol
sudo netstat -tulpn | grep :80

# Firewall kontrolü
sudo ufw status
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# DNS'in doğru olduğundan emin ol
dig udkdigital.cloud
```

### Traefik sertifikaları görmüyor

```bash
# Traefik loglarını kontrol et
docker-compose logs traefik

# Sertifika dosyalarının izinlerini kontrol et
ls -la /etc/letsencrypt/live/udkdigital.cloud/
```

### Sertifika yenileme çalışmıyor

```bash
# Certbot loglarını kontrol et
sudo tail -f /var/log/letsencrypt/letsencrypt.log

# Manuel yenileme dene
sudo certbot renew --force-renewal
```

---

## Hızlı Başlangıç (Traefik Otomatik)

1. `.env` dosyasında email'i ayarla:
   ```bash
   TRAEFIK_ACME_EMAIL=admin@udkdigital.cloud
   ```

2. Traefik'i başlat:
   ```bash
   docker-compose up -d traefik
   ```

3. İlk sertifika alımı 1-2 dakika sürebilir. Logları kontrol et:
   ```bash
   docker-compose logs -f traefik
   ```

4. Sertifikalar otomatik olarak alınır ve yenilenir! 🎉

