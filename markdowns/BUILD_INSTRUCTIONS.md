# Build Instructions

## @aurora/shared Paketini Build Etme

`@aurora/shared` paketi build edilmeden TypeScript derlemesi başarısız olur.

### Adımlar:

1. **Shared paketini build et:**
   ```bash
   cd packages/shared
   npm install
   npm run build
   ```

2. **Aurora-core'da bağımlılıkları güncelle:**
   ```bash
   cd ../../services/aurora-core
   npm install
   ```

3. **Build'i kontrol et:**
   ```bash
   npm run build
   ```

### Otomatik Build Script

Root dizinde bir build script'i çalıştırabilirsiniz:

```bash
# Windows (PowerShell)
cd packages/shared; npm install; npm run build; cd ../..
cd services/aurora-core; npm install; cd ../..

# Linux/Mac
cd packages/shared && npm install && npm run build && cd ../..
cd services/aurora-core && npm install && cd ../..
```

### Docker Build

Docker build sırasında shared paketi otomatik build edilir, ancak local development için yukarıdaki adımları takip edin.

### Sorun Giderme

Eğer hala `Cannot find module '@aurora/shared'` hatası alıyorsanız:

1. `packages/shared/dist` klasörünün var olduğundan emin olun
2. `packages/shared/package.json`'da `main` ve `types` alanlarının doğru olduğundan emin olun:
   ```json
   {
     "main": "dist/index.js",
     "types": "dist/index.d.ts"
   }
   ```
3. `services/aurora-core/node_modules/@aurora/shared` link'inin doğru olduğundan emin olun

