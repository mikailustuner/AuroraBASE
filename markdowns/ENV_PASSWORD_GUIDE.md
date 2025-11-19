# Özel Karakterli Şifreler için .env Kullanımı

## Sorun

Şifrende özel karakterler varsa (`*`, `%`, `#`, `$`, vb.) `.env` dosyasında sorun yaşayabilirsin.

Örnek şifre: `D*oumvRtM%Su#b7AMgBSk#7#`

## Çözüm 1: Tırnak İçine Alma (Önerilen)

`.env` dosyasında şifreyi **tırnak içine al**:

```env
# ✅ DOĞRU
POSTGRES_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
MINIO_ROOT_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
MINIO_SECRET_KEY="D*oumvRtM%Su#b7AMgBSk#7#"
```

## Çözüm 2: URL Encoding (DATABASE_URL için)

Eğer tırnak işe yaramazsa, `DATABASE_URL` için şifreyi URL encode et:

Özel karakterlerin URL encoding karşılıkları:
- `*` → `%2A`
- `%` → `%25`
- `#` → `%23`
- `$` → `%24`
- `&` → `%26`
- `+` → `%2B`
- `=` → `%3D`
- `?` → `%3F`
- `@` → `%40`

Örnek:
```env
POSTGRES_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
DATABASE_URL=postgresql://aurora:D%2AoumvRtM%25Su%23b7AMgBSk%237%23@postgres:5432/aurora-core
```

## Çözüm 3: Manuel URL Encoding

Online tool kullan:
- https://www.urlencoder.org/
- Şifreni yapıştır → Encode → Sonucu kullan

## Örnek .env Dosyası

```env
# PostgreSQL Configuration
POSTGRES_USER=aurora
POSTGRES_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
POSTGRES_DB=aurora-core

# MinIO Configuration
MINIO_ROOT_USER=aurora
MINIO_ROOT_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY="D*oumvRtM%Su#b7AMgBSk#7#"

# Domain Configuration
DOMAIN_BASE=udkdigital.cloud
CONTROL_PLANE_DOMAIN=udkdigital.cloud
TRAEFIK_ACME_EMAIL=admin@udkdigital.cloud
```

## Test Etme

1. `.env` dosyasını oluştur (tırnak içinde şifrelerle)
2. Docker Compose'u başlat:
   ```bash
   docker compose up -d
   ```
3. Logları kontrol et:
   ```bash
   docker compose logs aurora-core
   ```

Eğer hala sorun varsa, `DATABASE_URL`'i manuel olarak URL encode edilmiş şekilde yaz.

## Notlar

- **Tırnak kullan**: Çoğu durumda tırnak içine almak yeterli
- **URL Encoding**: Sadece `DATABASE_URL` için gerekli olabilir
- **Güvenlik**: `.env` dosyasını asla Git'e commit etme (`.gitignore`'da olmalı)

