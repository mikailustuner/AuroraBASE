# .env Dosyası Şablonu

Bu dosyayı `.env` olarak kopyalayın ve değerleri doldurun:

```bash
cp ENV_TEMPLATE.md .env
nano .env
```

## .env Dosyası İçeriği

```env
# ============================================
# AURORA STACK - ENVIRONMENT VARIABLES
# ============================================

# ============================================
# DOMAIN CONFIGURATION
# ============================================
# Ana domain adınız (örn: example.com)
DOMAIN_BASE=udkdigital.cloud
CONTROL_PLANE_DOMAIN=udkdigital.cloud

# Traefik Let's Encrypt email (SSL sertifikaları için)
TRAEFIK_ACME_EMAIL=mikailustuner@udkdigital.com

# ============================================
# POSTGRESQL DATABASE
# ============================================
# ÖNEMLİ: Güçlü bir şifre kullanın! Özel karakterler içerebilir.
# Şifre tırnak içine alınmalı: "şifreniz"
POSTGRES_USER=founder
POSTGRES_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"
POSTGRES_DB=aurora-core

# ============================================
# JWT AUTHENTICATION SECRETS
# ============================================
# ÖNEMLİ: Güvenlik için mutlaka değiştirin! Rastgele uzun stringler kullanın
# Örnek: openssl rand -base64 32
JWT_SECRET=2tm9PXYIvUEAysqsS3lc3PXz42oRgEMSe7axf46NoLI
JWT_REFRESH_SECRET=zftReY3jJ0j9T1LM+qePDGRf+uoTl92V4Azj4HrkQPo

# JWT token süreleri
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# ============================================
# MINIO OBJECT STORAGE
# ============================================
# MinIO root kullanıcı bilgileri
MINIO_ROOT_USER=founder
MINIO_ROOT_PASSWORD="D*oumvRtM%Su#b7AMgBSk#7#"

# MinIO access key ve secret key (uygulamalar için)
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY="D*oumvRtM%Su#b7AMgBSk#7#"

# ============================================
# KUBERNETES CONFIGURATION (Opsiyonel)
# ============================================
# Kubernetes kullanıyorsanız kubeconfig dosyasının yolu
# KUBECONFIG=/path/to/kubeconfig

# Kubernetes namespace prefix (varsayılan: aurora)
NAMESPACE_PREFIX=aurora

# ============================================
# VAULT CONFIGURATION (Opsiyonel)
# ============================================
# HashiCorp Vault kullanıyorsanız
# VAULT_ADDR=http://127.0.0.1:8200
# VAULT_TOKEN=your-vault-token

# ============================================
# SERVICE URLs (Docker Compose içinde otomatik ayarlanır)
# ============================================
# Bu değerler genellikle değiştirilmez, Docker Compose içinde otomatik ayarlanır
# AUTH_SERVICE_URL=http://aurora-auth:4601
# DATABASE_SERVICE_URL=http://aurora-database:4602
# STORAGE_SERVICE_URL=http://aurora-storage:4603
# REALTIME_SERVICE_URL=http://aurora-realtime:4604
# FUNCTIONS_SERVICE_URL=http://aurora-functions:4605

# ============================================
# ENVIRONMENT
# ============================================
# production, development, test
NODE_ENV=production

# ============================================
# OBSERVABILITY (Opsiyonel)
# ============================================
# OpenTelemetry için
# OTEL_ENABLED=true
# OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4317
```

## Önemli Notlar

1. **Şifreler**: Tüm şifreleri güçlü yapın ve özel karakterler varsa tırnak içine alın
2. **JWT Secrets**: Mutlaka değiştirin! `openssl rand -base64 32` ile oluşturabilirsiniz
3. **Domain**: DNS ayarlarınızı yaptığınızdan emin olun
4. **MinIO**: MinIO şifreleri de güçlü olmalı

## Hızlı Kurulum

```bash
# 1. .env dosyasını oluştur
cat > .env << 'EOF'
DOMAIN_BASE=example.com
CONTROL_PLANE_DOMAIN=example.com
TRAEFIK_ACME_EMAIL=admin@example.com
POSTGRES_USER=aurora
POSTGRES_PASSWORD="$(openssl rand -base64 16)"
POSTGRES_DB=aurora-core
JWT_SECRET="$(openssl rand -base64 32)"
JWT_REFRESH_SECRET="$(openssl rand -base64 32)"
MINIO_ROOT_USER=aurora
MINIO_ROOT_PASSWORD="$(openssl rand -base64 16)"
MINIO_ACCESS_KEY=aurora
MINIO_SECRET_KEY="$(openssl rand -base64 16)"
NODE_ENV=production
EOF

# 2. Değerleri kontrol et ve düzenle
nano .env
```

