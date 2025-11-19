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

FROM base as deps
WORKDIR /app/services/aurora-auth
COPY services/aurora-auth/package*.json ./
RUN rm -rf node_modules package-lock.json
RUN npm install --legacy-peer-deps
RUN test -d node_modules/@nestjs/throttler || (echo "ERROR: @nestjs/throttler not installed" && exit 1)
RUN test -d node_modules/helmet || (echo "ERROR: helmet not installed" && exit 1)
RUN test -d node_modules/compression || (echo "ERROR: compression not installed" && exit 1)
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json

FROM base as build
WORKDIR /app/services/aurora-auth
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_ENGINES_MIRROR=https://binaries.prisma.sh
COPY --from=deps /app/services/aurora-auth/node_modules ./node_modules
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY services/aurora-auth/package.json ./
COPY services/aurora-auth/tsconfig.json ./
COPY services/aurora-auth/nest-cli.json ./
RUN test -f tsconfig.build.json || printf '{\n  "extends": "./tsconfig.json",\n  "compilerOptions": {\n    "outDir": "./dist",\n    "rootDir": "./src",\n    "baseUrl": "./"\n  },\n  "include": ["src/**/*"],\n  "exclude": ["node_modules", "dist", "test", "**/*.spec.ts"]\n}\n' > tsconfig.build.json
COPY services/aurora-auth/prisma ./prisma
COPY services/aurora-auth/src ./src
COPY services/aurora-auth/src/project-auth ./src/project-auth
RUN test -f src/project-auth/project-auth.module.ts || (echo "ERROR: project-auth.module.ts not found after explicit copy" && exit 1)
RUN rm -rf ./dist ./tsconfig.tsbuildinfo ./.nest
RUN for i in 1 2 3 4 5 6 7 8 9 10; do npm run prisma:generate && break || (echo "Attempt $i failed, retrying..." && sleep 10); done || (echo "Prisma generate failed after 10 attempts" && exit 1)
RUN npm run build

FROM node:20-bullseye-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
RUN apt-get update && apt-get install -y curl python3 && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/services/aurora-auth/node_modules ./node_modules
RUN rm -rf ./node_modules/@aurora/shared
COPY --from=shared-build /app/packages/shared/dist ./node_modules/@aurora/shared/dist
COPY --from=shared-build /app/packages/shared/package.json ./node_modules/@aurora/shared/package.json
COPY --from=build /app/services/aurora-auth/dist ./dist
COPY --from=build /app/services/aurora-auth/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/services/aurora-auth/prisma ./prisma
COPY --from=build /app/services/aurora-auth/package.json ./package.json
COPY services/aurora-auth/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:4601/health/liveness || exit 1
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "dist/main.js"]

