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
COPY apps/engine/package.json apps/engine/
RUN npm ci

# ----------------------------
# Stage 2: Build the application
# ----------------------------
FROM deps AS build
COPY apps/backend apps/backend
COPY apps/types apps/types
COPY apps/engine apps/engine
WORKDIR /app/apps/backend
# codegen boots the app: it needs a throwaway .env with an APP_KEY
RUN cp .env.example .env && node ace generate:key --force && node ace codegen && rm .env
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
COPY apps/engine/package.json apps/engine/
RUN npm ci --omit=dev -w /app/apps/backend
COPY --from=build /app/apps/backend/build apps/backend/build
# the game engine ships as TypeScript source (exports ./src/index.ts): Node strips the types at runtime
COPY apps/engine/src apps/engine/src
WORKDIR /app/apps/backend/build
COPY docker_config/adonis/docker-entrypoint.js ./
EXPOSE 3333
CMD ["node", "docker-entrypoint.js"]
