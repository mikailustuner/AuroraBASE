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

# Build aurora-core
FROM base as deps
WORKDIR /app/services/aurora-core
COPY services/aurora-core/package*.json ./
# Clean install to ensure all dependencies are properly installed
RUN rm -rf node_modules package-lock.json
RUN npm install --legacy-peer-deps
# Verify critical packages are installed
RUN test -d node_modules/@nestjs/throttler || (echo "ERROR: @nestjs/throttler not installed" && exit 1)
RUN test -d node_modules/helmet || (echo "ERROR: helmet not installed" && exit 1)
RUN test -d node_modules/compression || (echo "ERROR: compression not installed" && exit 1)
# Remove any existing @aurora/shared (might be a symlink from file: dependency) and copy built package
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json

FROM base as build
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
WORKDIR /app/services/aurora-core
COPY --from=deps /app/services/aurora-core/node_modules ./node_modules
# Ensure shared package is available (remove any existing symlink/file first)
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
# Copy only necessary files, excluding old/cached files
COPY services/aurora-core/package.json ./
COPY services/aurora-core/tsconfig.json ./
COPY services/aurora-core/nest-cli.json ./
COPY services/aurora-core/prisma ./prisma
COPY services/aurora-core/src ./src
# Clean any existing build artifacts and TypeScript cache
RUN rm -rf ./dist ./tsconfig.tsbuildinfo ./.nest ./src/project-auth
RUN for i in 1 2 3 4 5 6 7 8 9 10; do npm run prisma:generate && break || (echo "Attempt $i failed, retrying..." && sleep 10); done || (echo "Prisma generate failed after 10 attempts" && exit 1)
RUN npm run build

FROM node:20-bullseye-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
RUN apt-get update && apt-get install -y curl python3 && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/services/aurora-core/node_modules ./node_modules
# Ensure shared package is in final image (remove any existing symlink/file first)
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY --from=build /app/services/aurora-core/dist ./dist
COPY --from=build /app/services/aurora-core/node_modules/.prisma ./node_modules/.prisma
# Copy Prisma schema and migrations for migration commands
COPY --from=build /app/services/aurora-core/prisma ./prisma
COPY --from=build /app/services/aurora-core/package.json ./package.json
# Copy entrypoint script
COPY services/aurora-core/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:4600/health/liveness || exit 1
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "dist/main.js"]