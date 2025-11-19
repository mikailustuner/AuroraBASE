# syntax=docker/dockerfile:1.5
FROM node:20-bullseye as deps
WORKDIR /app
COPY package*.json ./
RUN npm install -g npm@10 && if [ -f package-lock.json ]; then npm ci --legacy-peer-deps; else npm install --legacy-peer-deps; fi

FROM deps as build
ARG VITE_API_URL=http://localhost:4600
ENV VITE_API_URL=$VITE_API_URL
COPY . .
RUN npm run build

FROM nginx:1.25-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf