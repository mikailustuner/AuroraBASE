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

# Install aurora-functions dependencies
FROM base as deps
WORKDIR /app/services/aurora-functions
COPY services/aurora-functions/package*.json ./
RUN rm -rf node_modules package-lock.json
RUN npm install --legacy-peer-deps
RUN test -d node_modules/@nestjs/throttler || (echo "ERROR: @nestjs/throttler not installed" && exit 1)
RUN test -d node_modules/helmet || (echo "ERROR: helmet not installed" && exit 1)
RUN test -d node_modules/compression || (echo "ERROR: compression not installed" && exit 1)
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json

# Build aurora-functions
FROM base as build
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
WORKDIR /app/services/aurora-functions
COPY --from=deps /app/services/aurora-functions/node_modules ./node_modules
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY services/aurora-functions/package.json ./
COPY services/aurora-functions/tsconfig.json ./
COPY services/aurora-functions/nest-cli.json ./
COPY services/aurora-functions/prisma ./prisma
COPY services/aurora-functions/src ./src
RUN rm -rf ./dist ./tsconfig.tsbuildinfo ./.nest
RUN for i in 1 2 3 4 5; do npm run prisma:generate && break || sleep 5; done
RUN npm run build

FROM node:20-bullseye-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
RUN apt-get update && apt-get install -y curl python3 && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/services/aurora-functions/node_modules ./node_modules
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY --from=build /app/services/aurora-functions/dist ./dist
COPY --from=build /app/services/aurora-functions/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/services/aurora-functions/prisma ./prisma
COPY --from=build /app/services/aurora-functions/package.json ./package.json
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:4605/health/liveness || exit 1
CMD ["node", "dist/main.js"]

