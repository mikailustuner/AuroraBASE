# Hızlı Düzeltme: npm ci Hatası

## Sorun
`npm ci` komutu `package-lock.json` dosyası olmadığı için hata veriyor.

## Çözüm 1: Dockerfile Düzeltildi (Yapıldı ✅)
Dockerfile'lar güncellendi. Artık `package-lock.json` yoksa `npm install` kullanacak.

## Çözüm 2: package-lock.json Oluştur (Alternatif)

Eğer hala sorun yaşarsan, lokal olarak `package-lock.json` oluştur:

```bash
# Lokal bilgisayarında
cd services/aurora-core
npm install
# package-lock.json oluşacak

cd ../../apps/aurora-console
npm install
# package-lock.json oluşacak
```

Sonra dosyaları sunucuya aktar.

## Şimdi Ne Yapmalı?

1. **Dockerfile'lar güncellendi** - Tekrar build et:
   ```bash
   docker compose build
   ```

2. **Eğer hala hata alırsan**, lokal olarak `package-lock.json` oluştur ve sunucuya aktar.

3. **Servisleri başlat**:
   ```bash
   docker compose up -d
   ```

