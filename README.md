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

## run the whole app (docker)

```
docker compose up
```

Only Docker is needed. Open https://localhost and accept the local certificate. After a code change, add `--build`.

Without `.env` files, the values of `.env.example` and `apps/backend/.env.example` are used, and the backend generates its `APP_KEY` when it starts (`node ace generate:key`). To change the config, create `.env` and `apps/backend/.env` : they override the examples.

If ports 80/443 are refused (rootless Docker or Podman) : `HTTP_PORT=8080 HTTPS_PORT=8443 docker compose up`, then open https://localhost:8443. They can also be set in `.env`.

Services (`compose.yaml`) :
- `caddy` : reverse proxy on ports 80/443, serves the built frontend and forwards `/api/v1/*` to the backend
- `backend` : AdonisJS API on port 3333 (internal only), runs migrations at startup when `MIGRATE=true`
- `db` : Postgres 18, only reachable from the backend (`backend_net` is internal)

Env files :
- `.env` (root) : `VITE_API_URL`, `POSTGRES_*` for the db container, `URL` for the Caddy site address
- `apps/backend/.env` : backend config; set a fixed `APP_KEY` on a server. In Docker, `compose.yaml` forces `POSTGRES_HOST=db` and `NODE_ENV=production`. `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB` must match the root `.env`

### compose files

| file | use |
| --- | --- |
| `compose.yaml` | local : builds and runs the whole app |
| `compose.prod.yaml` | production : images published to GHCR, `.env` files required |
| `compose.dev.yaml` | development : Postgres only, for `npm run dev` |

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

## API conventions (backend)

The frontend calls the API through Tuyau, which infers request and response types **from the controllers themselves**. If every route follows the rules below, any backend change that breaks the contract breaks the frontend build instead of failing at runtime. The Swagger (see below) is the human-readable version of that contract.

### Rules

1. **Validate input with VineJS**: `await request.validateUsing(someValidator)`. Never `request.only()` / `request.input()` / `request.all()`.
   - Tuyau types the request `body` from the validator.
   - Invalid input gets a consistent `422` with `{ errors: [{ field, message, rule }] }`, which the frontend can map to form fields.
2. **Return with `serialize()`**: `return serialize({ ... })`. Never `response.ok(...)`.
   - Tuyau types the response from the returned value (`response.ok()` returns `void`, so the frontend gets no type).
   - Models always go through a transformer (`UserTransformer.transform(user)`), so private columns (password hash, 2FA secret...) never leak.
   - The payload is wrapped in `data` (`res.data.user` on the frontend).
3. **Errors**: throw instead of returning, e.g. `response.abort({ message: 'Invalid 2FA code' }, 401)`, so the success type stays clean. Validation errors are thrown by `validateUsing`, and `auth.getUserOrFail()` throws a `401`.
4. **Authenticated user**: `auth.getUserOrFail()`, not `auth.user!`.

### Example

```ts
// app/validators/book.ts
export const createBookValidator = vine.create({
  title: vine.string().trim().minLength(1).maxLength(100),
})

// app/controllers/books_controller.ts
export default class BooksController {
  async store({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { title } = await request.validateUsing(createBookValidator)

    const book = await Book.create({ title, userId: user.id })

    return serialize({ book: BookTransformer.transform(book) })
  }
}
```

```ts
// frontend: body and response are typed, no manual interface
const [res, error] = await client.api.books.store({ body: { title } }).safe()
res.data.book.title
```

### After changing a route

The types are regenerated automatically by `npm run dev`. Without the dev server: `cd apps/backend && node ace codegen`.

### Swagger

- UI: http://localhost:3333/docs (raw spec: `/swagger`), dev only, not exposed in production
- Generated by `adonis-autoswagger` from the routes, the validators and a JSDoc block on each controller method. **Every new route must have one**:

```ts
/**
 * @store
 * @summary Create a book
 * @description Anything the frontend needs to know (nullable fields, side effects...).
 * @requestBody <createBookValidator>
 * @responseBody 201 - {"data":{"book":{"id":1,"title":"Dune"}}}
 * @responseBody 409 - {"message":"Book already exists"}
 * @responseBody 422 - {"errors":[{"message":"The title field must be defined","rule":"required","field":"title"}]}
 */
async store({ request, serialize }: HttpContext) {
```

- The first line **must** be `@<methodName>`, otherwise the block is ignored.
- Responses are hand-written JSON on one line, matching what `serialize()` returns (wrapped in `data`). Don't put `null` in examples (the parser crashes): use an example value and list nullable fields in `@description`.
- Path params: `@paramPath id - Game id - @type(number) @required`. File upload: `@requestFormDataBody {"avatar":{"type":"string","format":"binary"}}`.
- Error bodies: validation and auth errors are `{"errors":[...]}`, business errors (`response.abort`, thrown `Exception`) are `{"message":"..."}`.

PR review: a backend route that doesn't follow these rules (including a missing Swagger block) gets a **Request changes**.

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

Known limitation : the VM runs a copy of `compose.prod.yaml`, named `compose.yaml` there. The deploy does not sync it : copy it by hand when it changes.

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
