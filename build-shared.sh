#!/bin/bash

# Build @aurora/shared package
echo "🔨 Building @aurora/shared package..."

cd packages/shared

if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

echo "🔨 Building TypeScript..."
npm run build

if [ $? -eq 0 ]; then
  echo "✅ @aurora/shared package built successfully!"
  echo ""
  echo "📦 dist/ folder contents:"
  ls -la dist/ 2>/dev/null || echo "   (dist folder not found - check for build errors)"
else
  echo "❌ Build failed!"
  exit 1
fi

cd ../..

echo ""
echo "✅ Done! You can now build aurora-core:"
echo "   cd services/aurora-core && npm run build"

