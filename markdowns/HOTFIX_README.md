# Database Hotfix Script

Migration'lar çalışmadıysa veya veritabanı tabloları eksikse, bu hotfix script'i tüm gerekli tabloları oluşturur.

## 📋 İçerik

Bu hotfix script'i şu tabloları oluşturur:

### Core Tables (aurora-core)
- `Project` - Projeler
- `ApiKey` - API anahtarları
- `DatabaseInstance` - Veritabanı örnekleri
- `StorageBucket` - Depolama bucket'ları
- `ServiceInstance` - Servis örnekleri
- `User` - Kullanıcılar
- `UserInvite` - Kullanıcı davetleri

### Admin Tables (aurora-core & aurora-auth)
- `AdminUser` - Admin kullanıcıları
- `Session` - Admin oturumları

### Project Feature Tables
- `ProjectAuthUser` - Proje kullanıcıları
- `ProjectAuthProvider` - OAuth sağlayıcıları
- `ProjectRLSPolicy` - Row Level Security politikaları
- `ProjectRealtimeChannel` - Realtime kanalları
- `ProjectEdgeFunction` - Edge fonksiyonları

## 🚀 Kullanım

### Linux/Mac

```bash
# Script'i çalıştırılabilir yap
chmod +x run-hotfix.sh

# Hotfix'i çalıştır
./run-hotfix.sh
```

### Windows (PowerShell)

```powershell
# Hotfix'i çalıştır
.\run-hotfix.ps1
```

### Manuel Kullanım

Eğer script'ler çalışmazsa, manuel olarak:

```bash
# 1. hotfix.sql dosyasını container'a kopyala
docker cp hotfix.sql $(docker-compose ps -q postgres):/tmp/hotfix.sql

# 2. SQL script'ini çalıştır
docker-compose exec -T postgres psql -U aurora -d aurora-core -f /tmp/hotfix.sql
```

**Not:** `.env` dosyasında farklı kullanıcı adı/şifre varsa, komutları buna göre güncelleyin:

```bash
docker-compose exec -T postgres psql -U YOUR_USER -d YOUR_DB -f /tmp/hotfix.sql
```

## ✅ Kontrol

Hotfix'in başarılı olduğunu kontrol etmek için:

```bash
# Tabloları listele
docker-compose exec postgres psql -U aurora -d aurora-core -c "\dt"

# Belirli bir tabloyu kontrol et
docker-compose exec postgres psql -U aurora -d aurora-core -c "\d Project"
```

## 🔄 Sonraki Adımlar

Hotfix tamamlandıktan sonra:

1. **Servisleri yeniden başlat:**
   ```bash
   docker-compose restart aurora-core aurora-auth aurora-functions
   ```

2. **Logları kontrol et:**
   ```bash
   docker-compose logs -f aurora-core
   ```

3. **Health check yap:**
   ```bash
   curl http://localhost:4600/health
   ```

## ⚠️ Önemli Notlar

- Bu script **idempotent**'tir - birden fazla kez çalıştırılabilir
- Mevcut tabloları **silmez** veya **değiştirmez**, sadece eksik olanları oluşturur
- Foreign key constraint'leri güvenli bir şekilde ekler (zaten varsa hata vermez)
- `updatedAt` trigger'ları otomatik olarak oluşturulur

## 🐛 Sorun Giderme

### "container bulunamadı" hatası

```bash
# PostgreSQL container'ının çalıştığından emin ol
docker-compose ps postgres

# Eğer çalışmıyorsa başlat
docker-compose up -d postgres
```

### "permission denied" hatası

```bash
# Script'e çalıştırma izni ver
chmod +x run-hotfix.sh
```

### "relation already exists" hatası

Bu normaldir - script zaten var olan tabloları atlar. Hata mesajlarını görmezden gelebilirsiniz.

### "foreign key constraint" hatası

Eğer foreign key constraint'leri eklenirken hata alırsanız, tabloların doğru sırayla oluşturulduğundan emin olun. Script bunu otomatik olarak yapar.

## 📝 Script Detayları

Script şunları yapar:

1. **ENUM'ları oluşturur** (ProjectStatus, ApiKeyType, ServiceType)
2. **Tüm tabloları oluşturur** (IF NOT EXISTS ile güvenli)
3. **Index'leri oluşturur** (unique ve normal index'ler)
4. **Foreign key constraint'leri ekler** (güvenli şekilde)
5. **Trigger'ları oluşturur** (updatedAt için otomatik güncelleme)

Tüm işlemler **IF NOT EXISTS** kontrolü ile yapılır, bu yüzden güvenle çalıştırılabilir.

