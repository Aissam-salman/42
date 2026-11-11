# Transcendance     Alice, Tim, Leo et Aissam

## required 
- Node.js ≥ 24.x
- npm ≥ 11.x
- docker & docker compose

## getting started (dev)

The database runs in Docker, backend and frontend run locally :
```
git clone https://github.com/AliceTh0rel/Transcendence
cd Transcendence
npm install
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
docker compose -f compose.dev.yaml up -d
cd apps/backend
node ace generate:key
node ace migration:run
cd ../..
npm run dev
```

`compose.dev.yaml` only starts Postgres, exposed on `127.0.0.1:5432`, using the `POSTGRES_*` variables of `apps/backend/.env`.

## production (docker)

```
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
docker compose up -d --build
```

Services (`compose.yaml`) :
- `caddy` : reverse proxy on ports 80/443, serves the built frontend and forwards `/api/v1/*` to the backend
- `backend` : AdonisJS API on port 3333 (internal only), runs migrations at startup when `MIGRATE=true`
- `db` : Postgres 18, only reachable from the backend (`backend_net` is internal)

Env files :
- `.env` (root) : `VITE_API_URL`, `POSTGRES_*` for the db container, `URL` for the Caddy site address
- `apps/backend/.env` : backend config; in Docker set `POSTGRES_HOST=db`, a non-empty `APP_KEY` and `NODE_ENV=production`

Images are published to `ghcr.io/aissam-salman/caddy_serv` and `ghcr.io/aissam-salman/transcendence_backend` (built for `linux/amd64`).

## scripts

| command | description |
| --- | --- |
| `npm run dev` | backend + frontend in watch mode (turbo) |
| `npm run build` | build all apps |
| `npm run lint` | lint all apps |
| `npm run typecheck` | typecheck all apps |
| `npm run test` | run tests |
| `make local` / `make run-docker` / `make test` | shortcuts |

## Stack

frontend: reactjs, react router, tuyau/core, zustand
backend: adonisjs mode api
database: postgresql
Devops: docker, caddy, github action and vps server
