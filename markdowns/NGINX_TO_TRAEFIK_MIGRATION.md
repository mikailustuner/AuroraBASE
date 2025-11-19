# Nginx'den Traefik'e Geçiş Rehberi

Port 80'de Nginx çalışıyor. Traefik'in SSL sertifikası alabilmesi için Nginx'i durdurup Traefik'e geçiş yapalım.

## Adım 1: Nginx'i Durdur

```bash
# Nginx servisini durdur
sudo systemctl stop nginx

# Nginx'in otomatik başlamasını engelle
sudo systemctl disable nginx

# Nginx'in durduğunu kontrol et
sudo systemctl status nginx
```

## Adım 2: Port 80'in Boş Olduğunu Kontrol Et

```bash
# Port 80'in boş olduğunu kontrol et
sudo ss -tulnp | grep :80

# Eğer hala bir şey görüyorsan, process'i zorla kapat
sudo fuser -k 80/tcp
```

## Adım 3: Traefik'i Başlat

```bash
# Docker Compose dizinine git
cd ~/Cloud

# Traefik'i başlat
docker-compose up -d traefik

# Traefik'in çalıştığını kontrol et
docker-compose ps traefik

# Traefik loglarını izle (SSL sertifika alımını görmek için)
docker-compose logs -f traefik
```

## Adım 4: Port 80'in Traefik Tarafından Kullanıldığını Doğrula

```bash
# Port 80'in Traefik tarafından kullanıldığını kontrol et
sudo ss -tulnp | grep :80

# Çıktı şöyle olmalı:
# tcp   LISTEN 0      4096   0.0.0.0:80   0.0.0.0:*   users:(("docker-proxy",pid=...))
```

## Adım 5: SSL Sertifikasının Alındığını Kontrol Et

```bash
# Traefik loglarında "Certificate obtained" mesajını ara
docker-compose logs traefik | grep -i certificate

# Veya tarayıcıdan test et
curl -I https://udkdigital.cloud
```

## Sorun Giderme

### Nginx hala çalışıyor

```bash
# Tüm Nginx process'lerini bul ve kapat
sudo pkill -9 nginx

# Veya process ID ile
ps aux | grep nginx
sudo kill -9 <PID>
```

### Port 80 hala kullanılıyor

```bash
# Hangi process port 80'i kullanıyor?
sudo lsof -i :80

# Veya
sudo netstat -tulpn | grep :80

# Process'i kapat
sudo kill -9 <PID>
```

### Traefik başlamıyor

```bash
# Traefik loglarını kontrol et
docker-compose logs traefik

# Traefik container'ını yeniden başlat
docker-compose restart traefik
```

## Nginx'i Tamamen Kaldırmak İstersen (Opsiyonel)

```bash
# Nginx'i kaldır
sudo apt remove nginx nginx-common
sudo apt purge nginx nginx-common
sudo apt autoremove

# Nginx config dosyalarını da silmek istersen
sudo rm -rf /etc/nginx
```

## Nginx'i Geri Yüklemek İstersen

```bash
# Nginx'i tekrar kur
sudo apt update
sudo apt install nginx

# Nginx'i başlat
sudo systemctl start nginx
sudo systemctl enable nginx
```

