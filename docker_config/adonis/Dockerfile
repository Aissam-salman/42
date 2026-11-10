FROM node:lts-bookworm-slim AS base

# ----------------------------
# Stage 1: Install all dependencies
# ----------------------------
FROM base AS deps
WORKDIR /app
#TODO: remove when switch to postgresql
RUN apt update && apt install build-essential python3 -y
COPY package*.json package.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
RUN npm ci

# ----------------------------
# Stage 2: Build the application
# ----------------------------
FROM deps AS build
COPY apps/backend apps/backend
WORKDIR /app/apps/backend
RUN node ace build

# ----------------------------
# Stage 3: Production runtime
# ----------------------------
FROM base AS production
WORKDIR /app
#TODO: remove when switch to postgresql
RUN apt update && apt install build-essential python3 -y
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
RUN npm ci --omit=dev -w /app/apps/backend
COPY --from=build /app/apps/backend/build apps/backend/build
WORKDIR /app/apps/backend/build
COPY docker_config/adonis/docker-entrypoint.js ./
EXPOSE 3333
CMD ["node", "docker-entrypoint.js"]
