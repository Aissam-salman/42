FROM node:lts-bookworm-slim AS base

# ----------------------------
# Stage 1: Install all dependencies
# ----------------------------
FROM base AS deps
WORKDIR /app
COPY package*.json package.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
COPY apps/types/package.json apps/types/
RUN npm ci

# ----------------------------
# Stage 2: Build the application
# ----------------------------
FROM deps AS build
COPY apps/backend apps/backend
COPY apps/types apps/types
WORKDIR /app/apps/backend
RUN node ace build

# ----------------------------
# Stage 3: Production runtime
# ----------------------------
FROM base AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
COPY apps/types/package.json apps/types/
RUN npm ci --omit=dev -w /app/apps/backend
COPY --from=build /app/apps/backend/build apps/backend/build
WORKDIR /app/apps/backend/build
COPY docker_config/adonis/docker-entrypoint.js ./
EXPOSE 3333
CMD ["node", "docker-entrypoint.js"]
