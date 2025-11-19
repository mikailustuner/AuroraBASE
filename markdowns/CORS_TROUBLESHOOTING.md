# CORS Sorun Giderme

## "CORS request did not succeed" Hatası

Bu hata genellikle backend'e hiç ulaşılamadığında oluşur (CORS hatası değil, connection hatası).

### 1. Backend'in Çalıştığını Kontrol Et

```bash
# Backend container'ının durumunu kontrol et
docker compose ps aurora-core

# Backend loglarını kontrol et
docker compose logs aurora-core

# Backend'e direkt istek at
curl http://localhost:4600/health
```

### 2. Port'un Açık Olduğunu Kontrol Et

```bash
# Port 4600'in dinlendiğini kontrol et
netstat -tulpn | grep 4600
# veya
ss -tulpn | grep 4600

# Windows'ta
netstat -ano | findstr :4600
```

### 3. Frontend Build'i Yeniden Yap

Vite environment variable'ları build-time'da inject edilir. Değişiklik yaptıysan rebuild gerekir:

```bash
# Frontend'i rebuild et
docker compose build aurora-console

# Tüm servisleri yeniden başlat
docker compose up -d
```

### 4. Browser Console'da Kontrol Et

Tarayıcı console'unda (F12) Network tab'ında:
- İsteğin gönderildiğini kontrol et
- Status code'u kontrol et
- CORS header'larını kontrol et

### 5. Backend CORS Ayarlarını Kontrol Et

Backend'in CORS ayarları `services/aurora-core/src/main.ts` dosyasında. Şu origin'ler izinli:
- `http://localhost:5173`
- `http://localhost:3000`
- `https://udkdigital.cloud`
- `https://console.udkdigital.cloud`

### 6. Production Domain Kullanıyorsan

Eğer `https://udkdigital.cloud` üzerinden erişiyorsan:

```yaml
# docker-compose.yml'de
aurora-console:
  build:
    context: ./apps/aurora-console
    args:
      VITE_API_URL: https://udkdigital.cloud
```

### 7. Nginx Reverse Proxy (Alternatif Çözüm)

Eğer hala sorun varsa, nginx reverse proxy kullanabilirsin:

```nginx
# nginx.conf (aurora-console container içinde)
location /api {
    proxy_pass http://aurora-core:4600;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

Sonra frontend'de:
```typescript
baseURL: '/api'  // VITE_API_URL yerine
```

### 8. Hızlı Test

```bash
# 1. Backend'i test et
curl http://localhost:4600/health

# 2. CORS'u test et
curl -H "Origin: http://localhost:5173" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     http://localhost:4600/auth/login -v

# 3. Login endpoint'ini test et
curl -X POST http://localhost:4600/auth/login \
     -H "Content-Type: application/json" \
     -H "Origin: http://localhost:5173" \
     -d '{"username":"aurora","password":"change_me_postgres"}' -v
```

### 9. Yaygın Sorunlar

**Sorun:** Backend container çalışmıyor
```bash
docker compose up -d aurora-core
docker compose logs -f aurora-core
```

**Sorun:** Port zaten kullanılıyor
```bash
# Hangi process port 4600'i kullanıyor?
lsof -i :4600
# veya
sudo netstat -tulpn | grep 4600
```

**Sorun:** Firewall engelliyor
```bash
# UFW kullanıyorsan
sudo ufw allow 4600/tcp
```

**Sorun:** Frontend build eski
```bash
docker compose build --no-cache aurora-console
docker compose up -d aurora-console
```

