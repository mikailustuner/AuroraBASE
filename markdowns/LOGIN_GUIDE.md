# Login Kılavuzu

## Giriş Bilgileri

Aurora Console'a giriş yapmak için `.env` dosyasındaki **POSTGRES_USER** ve **POSTGRES_PASSWORD** değerlerini kullanın.

### Varsayılan Giriş Bilgileri

Eğer `.env` dosyasını oluşturmadıysanız, varsayılan değerler:

- **Username:** `aurora`
- **Password:** `change_me_postgres`

### Özel Giriş Bilgileri

`.env` dosyasında şunları ayarladıysanız:

```env
POSTGRES_USER=myadmin
POSTGRES_PASSWORD=MySecurePassword123!
```

O zaman giriş bilgileri:

- **Username:** `myadmin`
- **Password:** `MySecurePassword123!`

## İlk Giriş

1. Tarayıcıda `http://localhost:5173` veya `https://udkdigital.cloud` açın
2. Login sayfasında:
   - **Username:** `.env` dosyasındaki `POSTGRES_USER` değeri
   - **Password:** `.env` dosyasındaki `POSTGRES_PASSWORD` değeri
3. "Sign In" butonuna tıklayın

## 2FA (İki Faktörlü Kimlik Doğrulama)

İlk girişten sonra 2FA'yı etkinleştirebilirsiniz:

1. Dashboard'a giriş yaptıktan sonra
2. Settings sayfasına gidin (yakında eklenecek)
3. 2FA'yı etkinleştirin
4. QR kodu Google Authenticator veya Authy ile tarayın
5. Bir sonraki girişte 2FA kodu istenecek

## Güvenlik Notları

⚠️ **ÖNEMLİ:**
- Production ortamında mutlaka güçlü şifreler kullanın
- `JWT_SECRET` ve `JWT_REFRESH_SECRET` değerlerini mutlaka değiştirin
- `.env` dosyasını asla Git'e commit etmeyin (`.gitignore`'da olmalı)

### JWT Secret Nedir?

JWT_SECRET ve JWT_REFRESH_SECRET, JWT token'larını imzalamak için kullanılan gizli anahtarlardır. Güvenlik için mutlaka rastgele ve uzun olmalıdır (en az 32 karakter).

**Örnek:**
```
JWT_SECRET=aB3xK9mP2qR7vT5wY8zA1bC4dE6fG9hI0jK2lM3nO4pQ5rS6tU7vW8xY9z
JWT_REFRESH_SECRET=X9zA8bC7dE6fG5hI4jK3lM2nO1pQ0rS9tU8vW7xY6zA5bC4dE3f
```

**Nasıl Oluşturulur?**

**Linux/Mac:**
```bash
# Script ile
bash generate-jwt-secrets.sh

# Veya manuel
openssl rand -base64 32
```

**Windows (PowerShell):**
```powershell
# Script ile
.\generate-jwt-secrets.ps1

# Veya manuel
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

**Online (güvenli değil, sadece test için):**
- https://randomkeygen.com/ (256-bit key seçin)

## Şifre Değiştirme

Şu anda şifre değiştirme özelliği yok. Şifreyi değiştirmek için:

1. `.env` dosyasındaki `POSTGRES_PASSWORD` değerini değiştirin
2. PostgreSQL container'ını yeniden başlatın:
   ```bash
   docker compose restart postgres
   ```
3. Yeni şifre ile giriş yapın

**Not:** Mevcut veriler korunur, sadece şifre değişir.

## Sorun Giderme

### "Invalid credentials" hatası alıyorum

1. `.env` dosyasını kontrol edin:
   ```bash
   cat .env | grep POSTGRES
   ```

2. Docker Compose'un doğru değerleri kullandığından emin olun:
   ```bash
   docker compose config | grep POSTGRES
   ```

3. PostgreSQL container'ını yeniden başlatın:
   ```bash
   docker compose restart postgres aurora-core
   ```

### Şifremde özel karakterler var (@, #, %, vb.)

`.env` dosyasında şifreyi tırnak içine alın:

```env
POSTGRES_PASSWORD="My@Secure#Password%123!"
```

Veya URL encode edilmiş halini kullanın (otomatik olarak yapılır).

