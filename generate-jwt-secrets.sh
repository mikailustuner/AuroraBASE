#!/bin/bash
# JWT Secret'ları oluştur

echo "JWT Secret'ları oluşturuluyor..."
echo ""
echo "# JWT AUTHENTICATION"
echo "JWT_SECRET=$(openssl rand -base64 32)"
echo "JWT_REFRESH_SECRET=$(openssl rand -base64 32)"
echo ""
echo "Bu değerleri .env dosyanıza kopyalayın!"

