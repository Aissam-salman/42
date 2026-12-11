*This project has been created as part of the 42 curriculum by althorel, tibras, TODO_login_leo, alamjada.*

# Aura (ft_transcendence)

## Description

**Aura** is a 1v1 card game played in the browser. Each player gets a hand of 8 cards and scores points by laying down poker hands (pair, straight, flush...) over 5 rounds. The player with the highest total wins.

Goal: build a complete web application (frontend, backend, database) around this game, playable live by two players on separate computers.

Key features:
- Sign up and log in with email and password, optional 2FA (TOTP).
- Profile with avatar upload, nickname and password change, account deletion.
- Online matches: private game with an invite code or link, or matchmaking.
- Server-authoritative game over WebSockets, with reconnection and forfeit.
- Friends: search, requests, friends list with online status.
- In-game chat between the two players.
- Local match: two players on the same screen.
- 3D arena with a crowd and dancers (Three.js).
- TODO: add or remove features (friends, stats, i18n...) so this list matches what is demoed.

## Instructions

### Prerequisites

- Node.js ≥ 24 and npm ≥ 11
- Docker and Docker Compose (or Podman)
- `make`
- Latest stable Google Chrome

### Environment

`.env` files are ignored by Git. Copy the examples and fill them:

| File | Content |
| --- | --- |
| `.env` (root) | `VITE_API_URL`, `POSTGRES_*` for the db container, `URL` for Caddy |
| `apps/backend/.env` | backend config: `APP_KEY`, `POSTGRES_*` (`POSTGRES_HOST=db` in Docker), `NODE_ENV` |
| `apps/frontend/.env` | frontend config (dev) |

`make install` creates the missing `.env` files and generates `APP_KEY` once.

### Run with Docker (single command)

```sh
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
docker compose up -d --build
```

Then open TODO_URL (HTTPS through Caddy). TODO: check the exact URL and that the self-signed certificate warning, if any, is explained here.

### Run in development

```sh
make          # install, start Postgres in Docker, then backend + frontend in watch mode
```

Backend on `:3333`, frontend on `:5173`. See [Developer documentation](#developer-documentation) for all commands.

## Team Information

| Member | Login | Role(s) | Responsibilities |
| --- | --- | --- | --- |
| Alice | althorel | Product Owner, Project Manager, Developer | writes the backlog (user stories, priorities), organizes meetings, tracks progress. TODO: complete |
| Aissam | TODO | Tech Lead, Developer | architecture and stack choices, code reviews, CI/CD and deployment. TODO: complete |
| Léo | TODO | Developer | TODO |
| Tim | TODO | Developer | TODO |

## Project Management

- **Backlog**: user stories on a shared Miro board, each with acceptance criteria, business rules and a MoSCoW priority (MUST / SHOULD / COULD). Examples: US01 account creation, US07 two-factor authentication, US08 join a game, US10 in-game chat, US11 game flow.
- **Module planning**: a Miro table listing each chosen module, its points and how it will be validated.
- **Architecture**: diagrams drawn on Miro before coding (see [Architecture](#architecture)).
- **Work organization**: TODO (how tasks were split, meeting rhythm).
- **Git workflow**: one `feature/*` branch per task, PR to `test` with CI and review, then PR `test` → `prod`, which deploys automatically. `main` receives the final version.
- **Tools**: Miro (backlog, diagrams, module planning), GitHub (PRs, reviews, Actions). TODO: others?
- **Communication**: TODO (Discord? Slack?).

## Architecture

![Architecture: two browsers reach Caddy over HTTPS; Caddy serves the React build and proxies to the AdonisJS backend (API + sockets), which talks to PostgreSQL](docs/architecture.png)

- Clients only talk to Caddy, over HTTPS (port 443).
- Caddy serves the built React files and forwards API and WebSocket traffic to AdonisJS over plain HTTP, inside the Docker network.
- Only the backend can reach PostgreSQL (internal network).

## Technical Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, React Router, Zustand, Tailwind CSS 4, Base UI, lucide-react, Three.js, socket.io-client |
| Backend | AdonisJS 7 (API mode), Lucid ORM, VineJS, socket.io, `@adonisjs/limiter`, Swagger (`adonis-autoswagger`) |
| Shared | `apps/engine` (game rules, pure TypeScript, tested with Vitest), `apps/types` (WebSocket contract), Tuyau (typed HTTP client inferred from the backend) |
| Database | PostgreSQL 18 |
| Infra | Docker Compose, Caddy (HTTPS reverse proxy), GitHub Actions, GHCR, Azure VM |
| Monorepo | npm workspaces + Turborepo |

Justification of the main choices:
- **React**: TODO.
- **AdonisJS**: TODO (batteries included: auth, ORM, validation, migrations).
- **PostgreSQL**: TODO (relational data: users, games, players; strong constraints; good AdonisJS support).
- **socket.io**: TODO (rooms per game, reconnection, acknowledgements).
- **Shared engine**: the same rules run on the server (authoritative) and in the browser (local match), so they cannot drift apart.
- **Tuyau**: request and response types come from the backend controllers, so a breaking API change fails the frontend build instead of failing at runtime.

## Database Schema

TODO: add a diagram (image or Mermaid). Current tables, from `apps/backend/database/migrations`:

```mermaid
erDiagram
  users ||--o{ auth_access_tokens : has
  users ||--o{ games_users : plays
  games ||--o{ games_users : has
  users ||--o{ friends : "user_id / friend_id"
  games ||--o{ games_cards : uses
  cards ||--o{ games_cards : in
  families ||--o{ cards : groups
  games ||--o{ rooms : has
  rooms ||--o{ messages : contains
  users ||--o{ messages : writes
```

| Table | Key fields |
| --- | --- |
| `users` | `id`, `nickname` (unique), `email` (unique), `password` (hashed), `avatar_url`, `two_factor_secret`, `is_two_factor_enabled` |
| `auth_access_tokens` | `tokenable_id` → users, `hash`, `abilities`, `expires_at` |
| `games` | `id`, `status`, `host_id` → users, `is_private`, `min_players`, `max_players`, `invite_code`, `invite_expires_at`, `current_turn_user_id`, `winner_id`, `state_version`, `seed`, `started_at`, `finished_at` |
| `games_users` | `game_id` → games, `user_id` → users (unique pair), `score`, `turn_order`, `player_status`, `disconnected_at` |
| `families`, `cards`, `games_cards` | card catalog and cards used in a game |
| `rooms`, `messages` | TODO: unused (in-game chat is not stored)? remove them or explain |
| `friends` | `user_id`, `friend_id` → users (unique pair), friend requests and friendships |
| `rate_limits` | `key`, `points`, `expire` (login rate limiting) |

## Features List

| Feature | Description | Member(s) |
| --- | --- | --- |
| Sign up / log in | email + password, hashed passwords, token auth, frontend and backend validation | TODO |
| 2FA | TOTP setup with QR code, enable/disable, code check at login | TODO |
| Profile | avatar upload, nickname and password change, account deletion | TODO |
| Lobby | create a private game, join by code or link, waiting room, matchmaking | TODO |
| Online match | server-authoritative game over socket.io, timer, reconnection, forfeit | TODO |
| Local match | two players on one screen | TODO |
| Game engine | deck, seeded shuffle, hand detection, scoring | TODO |
| Friends | search by nickname, send/accept/refuse requests, list, remove, online status | TODO |
| In-game chat | real-time messages between the two players, unread badge, 1000 chars max | Aissam |
| 3D arena | Three.js arena with crowd and dancers | TODO |
| Legal pages | Terms of Service (`/cgu`), TODO: Privacy Policy page (mandatory) | TODO |
| CI/CD | lint, typecheck, build on each PR; automatic deploy on `prod` | TODO |

## Modules

Each module must work fully during the evaluation, or it counts 0. Minimum 14 points, bonus up to +5.

| Module | Type | Points | How it is validated | Member(s) |
| --- | --- | --- | --- | --- |
| Web: framework for frontend and backend | Major | 2 | React (frontend) + AdonisJS (backend) | TODO |
| Web: real-time features with WebSockets | Major | 2 | socket.io: game moves and chat | TODO |
| Web: allow users to interact with other users | Major | 2 | in-game chat, profile, friends (search, request, accept/refuse, list, remove) | TODO |
| Web: ORM for the database | Minor | 1 | Lucid, integrated with AdonisJS | TODO |
| Web: custom-made design system | Minor | 1 | TODO: at least 10 reusable components, color palette, typography, icons | TODO |
| Accessibility: support for additional browsers | Minor | 1 | Chrome, Safari and Firefox. TODO: list browser-specific limitations | TODO |
| User Management: standard user management | Major | 2 | profile page and update, avatar with a default one, friends with online status | TODO |
| User Management: 2FA | Minor | 1 | TOTP with QR code | TODO |
| Gaming: complete web-based game | Major | 2 | Aura, 1v1 card game with clear rules and win condition | TODO |
| Gaming: remote players | Major | 2 | two computers, server-authoritative match, reconnection | TODO |
| Module of choice: CI/CD | Major | 2 | GitHub Actions + automatic deploy (justification below) | TODO |
| **Total** | | **18** | | |

TODO: CI/CD is not in the subject's list, so it can only count as a "Module of choice" with the justification below. Check with the team whether the 3D arena (Three.js, "advanced 3D graphics", Major) should be claimed too.

For each module, explain below how it was implemented and why it was chosen.

### Framework for frontend and backend
- Why: TODO.
- How: React 19 SPA built by Vite, served by Caddy; AdonisJS API under `/api/v1`.

### Real-time features (WebSockets)
- Why: TODO.
- How: socket.io server in `apps/backend/start/ws.ts`, authenticated with the user token. One room per game (`game:<id>`). Typed contract in `apps/types/ws_contract.ts`. Disconnections are detected and the player can reconnect.

### Remote players
- Why: TODO.
- How: the server holds the match state (`match_service.ts`) and runs the shared engine; clients only send actions and render the state they receive. TODO: latency and reconnection details.

### 2FA
- How: TOTP secret generated by the backend, QR code shown in the account security page, code required at login when enabled.

### Module of choice: CI/CD (Major)
- Why we chose it: TODO.
- Technical challenges: build and push Docker images to GHCR, deploy over SSH with a key restricted to one script, zero manual steps, keep `test` and `prod` in sync.
- Value for the project: every PR is linted, typechecked and built on Node 24 and 26 before merge; merging into `prod` deploys to the Azure VM in minutes.
- Why it deserves Major status: TODO (complexity comparable to other Majors: pipeline, container registry, secrets, remote deployment).
- How: see [CI/CD](#cicd).

### TODO: one subsection per remaining module (interact, ORM, design system, browsers, user management, game)

## Individual Contributions

### Alice (althorel)
- TODO: features, modules, components.
- Challenges: TODO.

### Tim (TODO)
- TODO.
- Challenges: TODO.

### Leo (TODO)
- TODO.
- Challenges: TODO.

### Aissam (TODO)
- In-game chat (socket events, server-side checks, chat popover with unread badge).
- Frontend refactor: one way to style game buttons and panels (`Button` variants, CSS classes).
- TODO: the rest (online game, 2FA, CI/CD, deployment...?).
- Challenges: TODO.

## Resources

- [React](https://react.dev/) · [Vite](https://vite.dev/) · [React Router](https://reactrouter.com/) · [Zustand](https://zustand.docs.pmnd.rs/) · [Tailwind CSS](https://tailwindcss.com/docs) · [Base UI](https://base-ui.com/)
- [AdonisJS](https://docs.adonisjs.com/) · [Lucid ORM](https://lucid.adonisjs.com/) · [VineJS](https://vinejs.dev/) · [Tuyau](https://tuyau.julr.dev/)
- [socket.io](https://socket.io/docs/v4/) · [Three.js](https://threejs.org/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/) · [Docker Compose](https://docs.docker.com/compose/) · [Caddy](https://caddyserver.com/docs/) · [GitHub Actions](https://docs.github.com/actions)
- [RFC 6238 (TOTP)](https://datatracker.ietf.org/doc/html/rfc6238) · [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- TODO: articles or tutorials the team used.

### Use of AI

TODO: be honest and specific, per member if needed. For example:
- Which tool(s): TODO (Claude Code, ChatGPT, Copilot...).
- For what: TODO (explaining concepts, code review, debugging, CI/CD setup, documentation...).
- Which parts of the project: TODO.
- What was written by hand and understood: TODO (every member must be able to explain their code).

## Known limitations

- TODO (e.g. `compose.yaml` on the VM is not synced by the deploy).

---

# Developer documentation


### required 
- Node.js ≥ 24.x
- npm ≥ 11.x
- docker & docker compose

### getting started (dev)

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

### production (docker)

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

### git workflow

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

### API conventions (backend)

The frontend calls the API through Tuyau, which infers request and response types **from the controllers themselves**. If every route follows the rules below, any backend change that breaks the contract breaks the frontend build instead of failing at runtime. The Swagger (see below) is the human-readable version of that contract.

#### Rules

1. **Validate input with VineJS**: `await request.validateUsing(someValidator)`. Never `request.only()` / `request.input()` / `request.all()`.
   - Tuyau types the request `body` from the validator.
   - Invalid input gets a consistent `422` with `{ errors: [{ field, message, rule }] }`, which the frontend can map to form fields.
2. **Return with `serialize()`**: `return serialize({ ... })`. Never `response.ok(...)`.
   - Tuyau types the response from the returned value (`response.ok()` returns `void`, so the frontend gets no type).
   - Models always go through a transformer (`UserTransformer.transform(user)`), so private columns (password hash, 2FA secret...) never leak.
   - The payload is wrapped in `data` (`res.data.user` on the frontend).
3. **Errors**: throw instead of returning, e.g. `response.abort({ message: 'Invalid 2FA code' }, 401)`, so the success type stays clean. Validation errors are thrown by `validateUsing`, and `auth.getUserOrFail()` throws a `401`.
4. **Authenticated user**: `auth.getUserOrFail()`, not `auth.user!`.

#### Example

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

#### After changing a route

The types are regenerated automatically by `npm run dev`. Without the dev server: `cd apps/backend && node ace codegen`.

#### Swagger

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

### CI/CD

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

### scripts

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

### Stack

frontend: reactjs, react router, tuyau/core, zustand
backend: adonisjs mode api
database: postgresql
Devops: docker, caddy, github actions, ghcr, azure vm
