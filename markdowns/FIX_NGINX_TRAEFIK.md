# Nginx ve Traefik Çakışması Düzeltme

## 🔴 Sorun
`https://udkdigital.cloud/login` adresinde 404 hatası alıyorsun ve `nginx/1.25.5` görüyorsun. Bu, sunucudaki Nginx'in hala çalıştığı ve Traefik'in önünde olduğu anlamına gelir.

## ✅ Çözüm

### 1. Nginx'i Durdur

```bash
# Nginx servisini durdur
sudo systemctl stop nginx

# Nginx'in otomatik başlamasını engelle
sudo systemctl disable nginx

# Nginx'in durduğunu kontrol et
sudo systemctl status nginx
```

### 2. Port 80 ve 443'ün Traefik Tarafından Kullanıldığını Kontrol Et

```bash
# Port 80'i kontrol et
sudo ss -tulnp | grep :80

# Çıktı şöyle olmalı (docker-proxy görünmeli):
# tcp   LISTEN 0      4096   0.0.0.0:80   0.0.0.0:*   users:(("docker-proxy",pid=...))

# Port 443'ü kontrol et
sudo ss -tulnp | grep :443

# Eğer hala nginx görüyorsan, zorla kapat
sudo pkill -9 nginx
```

### 3. Traefik'in Çalıştığını Kontrol Et

```bash
# Traefik container'ının çalıştığını kontrol et
docker-compose ps traefik

# Traefik loglarını kontrol et
docker-compose logs traefik | tail -20
```

### 4. Traefik'i Yeniden Başlat

```bash
cd ~/Cloud
docker-compose restart traefik

# Logları izle
docker-compose logs -f traefik
```

### 5. Test Et

```bash
# HTTP'den HTTPS'e yönlendirme testi
curl -I http://udkdigital.cloud

# HTTPS testi
curl -I https://udkdigital.cloud

# Tarayıcıdan test et
# https://udkdigital.cloud/login
```

## 🔍 Sorun Devam Ederse

### Nginx Hala Çalışıyorsa

```bash
# Tüm nginx process'lerini bul
ps aux | grep nginx

# Zorla kapat
sudo pkill -9 nginx

# Port'ları kontrol et
sudo lsof -i :80
sudo lsof -i :443

# Eğer hala nginx görüyorsan, process ID ile kapat
sudo kill -9 <PID>
```

### Traefik Çalışmıyorsa

```bash
# Traefik'i başlat
docker-compose up -d traefik

# Logları kontrol et
docker-compose logs traefik

# Hata varsa, container'ı yeniden oluştur
docker-compose up -d --force-recreate traefik
```

### DNS Cache Sorunu

Tarayıcıda DNS cache'i temizle:
- Chrome: `chrome://net-internals/#dns` → "Clear host cache"
- Firefox: Ayarlar → Network → DNS → "Clear DNS Cache"
- Veya tarayıcıyı tamamen kapat ve yeniden aç

## 📝 Notlar

- `aurora-console` container'ı içinde nginx çalışıyor (bu normal, frontend servisi)
- Sorun sunucudaki sistem nginx'i (port 80/443'ü kullanan)
- Traefik, `aurora-console` container'ına proxy yapıyor
- Nginx durdurulduktan sonra Traefik port 80/443'ü kullanacak

