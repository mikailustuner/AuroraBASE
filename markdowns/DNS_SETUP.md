# DNS Ayarları - udkdigital.cloud

## Gerekli DNS Kayıtları

Aşağıdaki DNS kayıtlarını domain sağlayıcında (Namecheap, GoDaddy, Cloudflare vb.) oluşturman gerekiyor:

### 1. Ana Domain (A Record)
```
udkdigital.cloud → Sunucu IP adresi
```

### 2. Control Plane API (A Record veya CNAME)
```
core.udkdigital.cloud → Sunucu IP adresi (veya udkdigital.cloud'a CNAME)
```

### 3. Traefik Dashboard (A Record veya CNAME)
```
monitor.udkdigital.cloud → Sunucu IP adresi (veya udkdigital.cloud'a CNAME)
```

### 4. Wildcard Subdomain (A Record veya CNAME) - Projeler için
```
*.apps.udkdigital.cloud → Sunucu IP adresi (veya udkdigital.cloud'a CNAME)
```

## Nginx ile Traefik Kullanımı

Eğer sunucunda zaten Nginx çalışıyorsa, iki seçeneğin var:

### Seçenek 1: Nginx'i Traefik'in Önüne Koy (Önerilen)
Nginx'i reverse proxy olarak kullan, Traefik'e yönlendir:

```nginx
# /etc/nginx/sites-available/udkdigital.cloud
server {
    listen 80;
    server_name core.udkdigital.cloud monitor.udkdigital.cloud *.apps.udkdigital.cloud;

    location / {
        proxy_pass http://localhost:80;  # Traefik'e yönlendir
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Seçenek 2: Nginx'i Kaldır, Sadece Traefik Kullan
Eğer Nginx'e ihtiyacın yoksa, Nginx'i durdur ve sadece Traefik kullan:

```bash
sudo systemctl stop nginx
sudo systemctl disable nginx
```

## .env Dosyası Ayarları

`.env` dosyasında şunları ayarla:

```env
# Domain Configuration
DOMAIN_BASE=udkdigital.cloud
CONTROL_PLANE_DOMAIN=udkdigital.cloud
TRAEFIK_ACME_EMAIL=admin@udkdigital.cloud  # Let's Encrypt için email

# PostgreSQL Configuration
POSTGRES_USER=aurora
POSTGRES_PASSWORD=GÜÇLÜ_BİR_ŞİFRE
POSTGRES_DB=aurora-core

# MinIO Configuration
MINIO_ROOT_USER=aurora
MINIO_ROOT_PASSWORD=GÜÇLÜ_BİR_MINIO_ŞİFRE
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY=GÜÇLÜ_BİR_MINIO_SECRET_KEY
```

## Test Etme

DNS ayarları yapıldıktan sonra (genellikle 5-60 dakika sürer):

1. **Control Plane API**: `https://core.udkdigital.cloud/health`
2. **Traefik Dashboard**: `https://monitor.udkdigital.cloud/traefik`
3. **Proje URL'i**: `https://{project-slug}.apps.udkdigital.cloud`

## Önemli Notlar

- DNS değişikliklerinin yayılması 5-60 dakika sürebilir
- Let's Encrypt SSL sertifikaları otomatik oluşturulacak
- Port 80 ve 443'ün açık olması gerekiyor (firewall kontrolü yap)
- Eğer Nginx kullanıyorsan, port çakışması olmaması için Nginx'i farklı portlara taşı veya durdur

