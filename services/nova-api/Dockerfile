# syntax=docker/dockerfile:1.5
FROM node:20-bullseye as base
WORKDIR /app
COPY package*.json ./
RUN npm install -g npm@10

FROM base as deps
RUN npm ci

FROM base as build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-bullseye-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
CMD ["node", "dist/index.js"]

