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

In normal use you don't deploy by hand: merging into `prod` deploys automatically (see below).

## git workflow

```
feature/<name>  ──PR──▶  test  ──PR──▶  prod  ──▶  deployed
```

```
Créer la branche

git fetch origin
git switch -c feature/<name> origin/test
git push -u origin feature/<name>

En cours de route

Si test avance pendant que tu travailles, récupère ses changements dans ta branche avant d'ouvrir la PR :

git fetch origin
git merge origin/test
```

- one branch per feature, always prefixed with `feature/` (otherwise CI doesn't run on push)
- open a PR to `test` and wait for green checks before merging
- `test` → `prod` with **Create a merge commit** only (squash/rebase make `test` and `prod` diverge)
- no direct push to `prod`; if it happens, merge `prod` back into `test`
- `main` is kept as a base branch

## CI/CD

Workflow: `.github/workflows/main.yml`

| event | `build-app` | `deploy` |
| --- | --- | --- |
| push on `main`, `feature/**`, `test` | ✅ | — |
| PR to `test` or `prod` | ✅ (on the merge result) | — |
| push on `prod` (merged PR) | ✅ | ✅ if `build-app` passes |

- `build-app` : `npm ci`, lint, typecheck, build on Node 24 and 26 (`fail-fast: false`)
- concurrency : one run per branch, newer runs cancel older ones, except on `prod` where deploys queue
- `deploy` :
  1. login to GHCR, build and push the `caddy` and `backend` images
  2. SSH to the VM as a dedicated user whose key can only run the deploy script
  3. the script pulls the images, runs `docker compose up -d --no-build --wait` and prunes old images

Repo secrets : `TOKEN_WRITE_PACKAGE`, `SSH_PRIVATE_KEY`, `SSH_USER`, `VPS_ADDRESS`, `KNOWN_HOSTS`.

Known limitation : `compose.yaml` on the VM is not synced by the deploy. Copy it by hand when it changes (see `last_option_plus_cicd_upgrade.md`).

When a check is red : open the **Actions** tab, click the failed step, and reproduce locally with the matching `npm run` script.

## scripts

| command | description |
| --- | --- |
| `npm run dev` | backend + frontend in watch mode (turbo) |
| `npm run build` | build all apps |
| `npm run lint` | lint all apps |
| `npm run typecheck` | typecheck all apps |
| `npm run test` | run tests |
| `make install` | `npm ci`, create missing `.env` files, generate `APP_KEY` once |
| `make` / `make local` | install, start the dev db and wait until it is healthy, then `npm run dev` |
| `make migration` | run backend migrations against the dev db |
| `make clean` | stop the dev db, remove build outputs |
| `make fclean` | `clean` + wipe the dev db volume and `node_modules` |
| `make re` | `fclean` then `local` |
| `make local` / `make run-docker` / `make test` | shortcuts |

## Stack

frontend: reactjs, react router, tuyau/core, zustand
backend: adonisjs mode api
database: postgresql
Devops: docker, caddy, github actions, ghcr, azure vm
