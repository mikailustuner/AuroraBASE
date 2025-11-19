# Aurora Console Build ve Çalıştırma Rehberi

## 🚀 Hızlı Başlangıç (Docker Compose)

### 1. Sadece Console'u Build ve Çalıştır

```bash
# Console'u rebuild et (değişiklikler için)
docker compose build aurora-console

# Console'u başlat
docker compose up -d aurora-console

# Logları izle
docker compose logs -f aurora-console
```

### 2. Tüm Servisleri Build ve Çalıştır

```bash
# Tüm servisleri build et
docker compose build

# Tüm servisleri arka planda başlat
docker compose up -d

# Durumu kontrol et
docker compose ps

# Logları izle
docker compose logs -f
```

### 3. Console'a Erişim

- **Local:** http://localhost:5173
- **Production:** https://console.udkdigital.cloud (Traefik üzerinden)

---

## 🛠️ Local Development (Hot Reload)

### 1. Dependencies Yükle

```bash
cd apps/aurora-console
npm install
```

### 2. Development Server Başlat

```bash
npm run dev
```

- **Local:** http://localhost:5173 (Vite default port)
- Hot reload aktif - kod değişikliklerinde otomatik yenilenir

### 3. Build (Production)

```bash
npm run build
```

Build çıktısı `dist/` klasörüne oluşturulur.

---

## 🔄 Değişiklik Sonrası Yeniden Build

### Docker ile:

```bash
# Console'u durdur
docker compose stop aurora-console

# Yeniden build et (cache kullanmadan)
docker compose build --no-cache aurora-console

# Tekrar başlat
docker compose up -d aurora-console
```

### Hızlı Rebuild (cache ile):

```bash
docker compose up -d --build aurora-console
```

---

## 🐛 Sorun Giderme

### Console Build Hatası

```bash
# Build loglarını detaylı göster
docker compose build --progress=plain aurora-console

# Node modules temizle ve yeniden build
cd apps/aurora-console
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Port Çakışması (5173)

```bash
# Windows PowerShell
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :5173
kill -9 <PID>
```

### Container Logları

```bash
# Console logları
docker compose logs aurora-console

# Son 100 satır
docker compose logs --tail=100 aurora-console

# Canlı takip
docker compose logs -f aurora-console
```

### Container'a Gir ve İncele

```bash
# Container'a bash ile gir
docker compose exec aurora-console sh

# Container içinde dosyaları kontrol et
ls -la /usr/share/nginx/html
```

---

## 📝 Environment Variables

Console için `.env` dosyasında veya `docker-compose.yml` içinde:

```yaml
aurora-console:
  build:
    context: ./apps/aurora-console
    args:
      VITE_API_URL: https://api.udkdigital.cloud  # Backend API URL
```

Local development için `apps/aurora-console/.env.local`:

```env
VITE_API_URL=http://localhost:4600
```

---

## ✅ Build Kontrol Listesi

- [ ] `apps/aurora-console/package.json` dependencies güncel
- [ ] `tailwind.config.ts` doğru yapılandırılmış
- [ ] `vite.config.ts` doğru yapılandırılmış
- [ ] `VITE_API_URL` environment variable set edilmiş
- [ ] Backend servisleri çalışıyor (aurora-control-plane, aurora-auth)
- [ ] Port 5173 boşta

---

## 🎨 Yeni Tasarım Kontrolü

Build sonrası kontrol edilecekler:

1. **Neon renkler görünüyor mu?** (Cyan, Blue, Magenta)
2. **Glassmorphism efektleri çalışıyor mu?** (Blur, transparency)
3. **Animasyonlar aktif mi?** (Hover effects, transitions)
4. **Fontlar yüklendi mi?** (Space Grotesk, Inter)
5. **Responsive tasarım çalışıyor mu?** (Mobile, tablet, desktop)

---

## 🔗 İlgili Dosyalar

- `apps/aurora-console/Dockerfile` - Docker build config
- `apps/aurora-console/package.json` - Dependencies ve scripts
- `apps/aurora-console/vite.config.ts` - Vite configuration
- `apps/aurora-console/tailwind.config.ts` - Tailwind theme
- `docker-compose.yml` - Service definitions

