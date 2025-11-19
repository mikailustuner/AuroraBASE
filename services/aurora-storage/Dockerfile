FROM node:20-bullseye as base
WORKDIR /app
RUN npm install -g npm@10

# Build shared package first
FROM base as shared-build
WORKDIR /app/packages/shared
COPY packages/shared/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --legacy-peer-deps; else npm install --legacy-peer-deps; fi
COPY packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm run build

# Install aurora-storage dependencies
FROM base as deps
WORKDIR /app/services/aurora-storage
COPY services/aurora-storage/package*.json ./
RUN rm -rf node_modules package-lock.json
RUN npm install --legacy-peer-deps
RUN test -d node_modules/@nestjs/throttler || (echo "ERROR: @nestjs/throttler not installed" && exit 1)
RUN test -d node_modules/helmet || (echo "ERROR: helmet not installed" && exit 1)
RUN test -d node_modules/compression || (echo "ERROR: compression not installed" && exit 1)
RUN test -d node_modules/@types/multer || (echo "ERROR: @types/multer not installed" && exit 1)
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json

# Build aurora-storage
FROM base as build
WORKDIR /app/services/aurora-storage
COPY --from=deps /app/services/aurora-storage/node_modules ./node_modules
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY services/aurora-storage/package.json ./
COPY services/aurora-storage/tsconfig.json ./
COPY services/aurora-storage/nest-cli.json ./
COPY services/aurora-storage/src ./src
RUN rm -rf ./dist ./tsconfig.tsbuildinfo ./.nest
RUN npm run build

FROM node:20-bullseye-slim
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/services/aurora-storage/node_modules ./node_modules
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY --from=build /app/services/aurora-storage/dist ./dist
COPY --from=build /app/services/aurora-storage/package.json ./package.json
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:4603/health/liveness || exit 1
CMD ["node", "dist/main.js"]

