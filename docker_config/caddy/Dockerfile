FROM caddy:2.11.9-alpine AS base
# ----------------------------
# Stage 1: Install all dependencies
# ----------------------------
FROM node:24-alpine AS builder
WORKDIR /app
RUN apk update && apk add --no-cache --update build-base python3
COPY package*.json package.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
RUN npm ci
# ----------------------------
# Stage 2: Build the application
# ----------------------------
FROM builder AS build
ENV NODE_ENV=production
COPY apps apps
WORKDIR /app/apps/frontend
RUN npm run build
# ----------------------------
# Stage 3: Production runtime
# ----------------------------
FROM base AS production
WORKDIR /app
COPY --from=build /app/apps/frontend/dist /srv
COPY ./docker_config/caddy/Caddyfile /etc/caddy/Caddyfile
