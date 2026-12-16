*This project has been created as part of the 42 curriculum by althorel, tibras, lclement, alamjada.*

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
- Statistics: wins / losses / draws, latest matches, achievements and leaderboard.
- Ambiance music and dance tracks, with a mute button.

## Instructions

### Prerequisites

- Node.js ≥ 24 and npm ≥ 11
- Docker and Docker Compose (or Podman)
- `make`
- Latest stable Google Chrome

### Environment

`.env` files are ignored by Git. Each one has an `.env.example` next to it:

| File | Content |
| --- | --- |
| `.env` (root) | `VITE_API_URL`, `POSTGRES_*` for the db container, `URL` for Caddy |
| `apps/backend/.env` | backend config: `APP_KEY`, `POSTGRES_*` (`POSTGRES_HOST=db` in Docker), `NODE_ENV` |
| `apps/frontend/.env` | frontend config (dev) |

`make install` creates the missing `.env` files and generates `APP_KEY` once.

### Run with Docker (single command)

```sh
docker compose up
```

It builds and starts the database, the backend (migrations included) and Caddy. Only Docker Compose ≥ 2.24 is needed, no `.env` to create: the values of the `.env.example` files are the defaults, and the backend generates its `APP_KEY` when it starts. A `.env` file overrides these values.

If ports 80/443 are refused (rootless Docker or Podman): `HTTP_PORT=8080 HTTPS_PORT=8443 docker compose up`, then open https://localhost:8443.

`.env.example` sets `URL=localhost`: open https://localhost. Caddy serves HTTPS with a certificate from its own local authority, so the browser shows a warning the first time: accept it to continue.

### Run in development

```sh
make          # install, start Postgres in Docker, then backend + frontend in watch mode
```

Backend on `:3333`, frontend on `:5173`. See [Developer documentation](#developer-documentation) for all commands.

## Team Information

| Member | Login | Role(s) | Responsibilities |
| --- | --- | --- | --- |
| Alice | althorel | Product Owner, Project Manager, Developer | backlog and user stories on Miro, weekly meetings, module decisions, Figma mockups, friends system |
| Aissam | alamjada | Tech Lead, Developer | base architecture, Docker and CI/CD, frontend authentication, 2FA, WebSockets and chat, PR merges and conflict resolution, documentation |
| Leo | lclement | Developer (backend) | authentication and account backend, lobby and game lifecycle API, legal pages |
| Tim | tibras | Developer (game) | game design and rules, game engine, card design, game interface, 3D arena and animated characters |

## Project Management

- **Backlog**: user stories on a shared Miro board, each with acceptance criteria, business rules and a MoSCoW priority (MUST / SHOULD / COULD). Examples: US01 account creation, US07 two-factor authentication, US08 join a game, US10 in-game chat, US11 game flow.
- **Module planning**: a Miro table listing each chosen module, its points and how it will be validated.
- **Architecture**: diagrams drawn on Miro before coding (see [Architecture](#architecture)).
- **Work organization**: the PO wrote the backlog; each member then picked a user story and built it end to end (backend and frontend when needed), so everyone worked across the stack. One meeting per week, led by the PO/PM, to review progress, pick the next stories and decide which modules to take.
- **Git workflow**: one `feature/*` branch per user story, to keep history clean and readable. Every branch goes through a PR to `test` (CI + review), then `test` goes to `prod` through a PR, which deploys automatically. `main` receives the final version.
- **Tools**: Miro (all project documents: backlog, user stories, diagrams, module planning), Figma (mockups), GitHub (PRs, reviews, Actions).
- **Communication**: Discord for day-to-day communication.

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
- **React**: already mastered by part of the team, easy to pick up for the others, abundant documentation and a rich ecosystem (React Router, Zustand, Base UI, Three.js bindings...).
- **AdonisJS**: same philosophy as Laravel (clear MVC structure, conventions, good documentation) but in TypeScript, the same language as the frontend: coming from C/C++, most of the team only had one language to learn. It is batteries-included: API token auth, hashing, rate limiting, sessions, route middleware, validation (VineJS), ORM and migrations (Lucid) are first-party packages maintained together. With Express, each of these would be a separate dependency to pick, wire and keep compatible.
- **PostgreSQL**: our data is relational (users, games, players, friends), and foreign keys, unique pairs and cascades keep it consistent, including when several users act at the same time. It is robust, proven and fully supported by Lucid. SQLite would have been enough for our load, but PostgreSQL runs as its own container and matches a real production setup.
- **socket.io**: built-in rooms (one room per game, so a message or a game update only reaches its players) and automatic reconnection, which native WebSockets would have required us to write ourselves.
- **Shared engine**: the same rules run on the server (authoritative) and in the browser (local match), so they cannot drift apart.
- **Tuyau**: request and response types come from the backend controllers, so a breaking API change fails the frontend build instead of failing at runtime.

## Database Schema

Tables and relations, from `apps/backend/database/migrations`:

```mermaid
erDiagram
  users ||--o{ auth_access_tokens : has
  users ||--o{ games_users : plays
  games ||--o{ games_users : has
  users ||--o{ friends : "user_id / friend_id"
  games ||--o{ games_cards : uses
  cards ||--o{ games_cards : in
  families ||--o{ cards : groups
```

| Table | Key fields and types |
| --- | --- |
| `users` | `id` integer PK, `nickname` varchar(255) unique, `email` varchar(254) unique, `password` varchar(255) (scrypt hash), `avatar_url` varchar(255), `two_factor_secret` varchar(255), `is_two_factor_enabled` boolean |
| `auth_access_tokens` | `id` integer PK, `tokenable_id` integer → users, `hash` varchar(255), `abilities` text, `expires_at` timestamp |
| `games` | `id` integer PK, `status` varchar(20), `host_id` / `current_turn_user_id` / `winner_id` integer → users, `is_private` boolean, `min_players` / `max_players` integer, `invite_code` varchar(32) unique, `invite_expires_at` timestamp, `state_version` integer, `seed` integer, `started_at` / `finished_at` timestamp |
| `games_users` | `id` integer PK, `game_id` integer → games and `user_id` integer → users (unique pair), `score` integer, `turn_order` integer, `player_status` varchar(20), `result` varchar(16) (`WIN`, `LOSS`, `DRAW`), `disconnected_at` timestamp |
| `families` | `id` integer PK, `name` varchar(255) unique |
| `cards` | `id` integer PK, `family_id` integer → families, `name` varchar(255), `image_url` varchar(255), `value` integer |
| `games_cards` | `id` integer PK, `game_id` integer → games and `card_id` integer → cards (unique pair) |
| `friends` | `id` integer PK, `user_id` / `friend_id` integer → users (unique pair), `status` varchar(255) (`pending`, `accepted`) |
| `rate_limits` | `key` varchar(255) PK, `points` integer, `expire` bigint (login rate limiting) |

## Features List

| Feature | Description | Member(s) |
| --- | --- | --- |
| Sign up / log in | email + password, hashed passwords, token auth, frontend and backend validation | Leo (backend), Aissam (frontend) |
| 2FA | TOTP setup with QR code, enable/disable, code check at login | Leo (backend), Aissam (frontend, login flow) |
| Profile | avatar upload, nickname and password change, account deletion | Leo (backend), Aissam (frontend) |
| Lobby | create a private game, join by code or link, waiting room, matchmaking | Leo (backend), Tim (frontend) |
| Online match | server-authoritative game over socket.io, timer, reconnection, forfeit | Aissam (WebSocket game), Leo (lifecycle API), Tim (interface) |
| Local match | two players on one screen | Tim |
| Game engine | deck, seeded shuffle, hand detection, scoring | Tim |
| Friends | search by nickname, send/accept/refuse requests, list, remove, online status | Alice, Leo (online status) |
| In-game chat | real-time messages between the two players, unread badge, 1000 chars max | Aissam |
| 3D arena | Three.js arena with crowd and dancers | Tim |
| Statistics | wins / losses / draws, 3 latest matches with date, result and opponent, achievements (1, 10, 50 matches), leaderboard | Leo |
| Music | ambiance track, dance tracks matching the hand played, mute button | Aissam |
| Legal pages | Terms of Service (`/cgu`), Privacy Policy (`/privacy`) and Contact (`/contact`), linked from the footer of every public page | Leo (texts), Aissam (pages) |
| CI/CD | lint, typecheck, build on each PR; automatic deploy on `prod` | Aissam |

## Modules

Each module must work fully during the evaluation, or it counts 0. Minimum 14 points, bonus up to +5.

| Module | Type | Points | How it is validated | Member(s) |
| --- | --- | --- | --- | --- |
| Web: framework for frontend and backend | Major | 2 | React (frontend) + AdonisJS (backend) | Aissam (setup), all |
| Web: real-time features with WebSockets | Major | 2 | socket.io: game moves and chat | Aissam |
| Web: allow users to interact with other users | Major | 2 | in-game chat, profile, friends (search, request, accept/refuse, list, remove) | Alice (friends), Aissam (chat), Leo (profile) |
| Web: ORM for the database | Minor | 1 | Lucid, integrated with AdonisJS | Alice (models), Leo |
| Web: custom-made design system | Minor | 1 | 13 reusable components in `components/ui`, color palette, typography, icons (see [Design system](#design-system)) | Alice (Figma mockups), Aissam (components) |
| Accessibility: support for additional browsers | Minor | 1 | Chrome, Safari and Firefox. TODO: list browser-specific limitations | TODO |
| User Management: standard user management | Major | 2 | profile page and update, avatar with a default one, friends with online status | Leo, Aissam, Alice |
| User Management: game statistics and match history | Minor | 1 | `/score` page: statistics, latest matches, achievements, leaderboard | Leo |
| User Management: 2FA | Minor | 1 | TOTP with QR code | Leo, Aissam |
| Gaming: complete web-based game | Major | 2 | Aura, 1v1 card game with clear rules and win condition | Tim |
| Gaming: remote players | Major | 2 | two computers, server-authoritative match, reconnection | Aissam, Leo, Tim |
| Gaming: advanced 3D graphics | Major | 2 | Three.js arena: animated characters reacting to the game, instanced crowd, toon shading with outlines, shadows | Tim |
| Module of choice: CI/CD | Major | 2 | GitHub Actions + automatic deploy (justification below) | Aissam |
| **Total** | | **21** | | |

CI/CD is not in the subject's list: it is claimed as a "Module of choice" with the justification below.

The minimum is 14 points and the bonus is capped at 5, so 19 points count at most: 21 points leave two points of margin.

For each module, explain below how it was implemented and why it was chosen.

### Framework for frontend and backend
- Why: the reasons are detailed in [Technical Stack](#technical-stack): React was already known and has a rich ecosystem; AdonisJS brings a Laravel-like, batteries-included backend in the same language as the frontend.
- How: React 19 SPA built by Vite, served by Caddy; AdonisJS API under `/api/v1`.

### Real-time features (WebSockets)
- Why: Aura is a card duel: each player must see the other's moves, the timer and the chat instantly, without refreshing the page.
- How: socket.io server in `apps/backend/start/ws.ts`, authenticated with the user token. One room per game (`game:<id>`). Typed contract in `apps/types/ws_contract.ts`. Disconnections are detected and the player can reconnect.

### Remote players
- Why: the point of Aura is an aura duel between two players, each on their own computer, so the game had to be playable remotely and in real time.
- How: the server holds the match state (`match_service.ts`) and runs the shared engine; clients only send actions and render the state they receive, so latency cannot desync the players. When a player disconnects, the match waits for them for 60 seconds (grace period): they can come back from another tab or after a reload and get the current state. If they do not, the game ends and the other player wins.

### 2FA
- Why: a password alone is a single point of failure; 2FA (US07 in our backlog, MUST) protects accounts even if a password leaks.
- How: TOTP (`otplib`) secret generated by the backend, QR code shown in the account security page, code required at login when enabled.

### Module of choice: CI/CD (Major)
- **Why we chose it**: to deploy to production automatically and test the application in real conditions (HTTPS, real domain, Docker images, several remote users) all along the project, not only at the end.
- **Technical challenges**:
  - protect access to the VM: GitHub Actions connects over SSH as a dedicated user whose key can only run the deploy script (least privilege);
  - keep errors out of production: every PR to `test` and `prod` is linted, typechecked and built on Node 24, and the deploy only runs if that build passes;
  - keep secrets safe: credentials live in GitHub repository secrets and in `.env` files on the VM, never in the repository;
  - containerize the whole application (Caddy + built frontend, backend, PostgreSQL) and publish the images to GHCR.
- **Value for the project**: merging into `prod` deploys to the Azure VM in minutes with no manual step; every member tests their feature in production conditions; a red check blocks a broken merge.
- **Why it deserves Major status**: it took about one week of full-time work and covers a whole chain: project and framework initialization, Dockerfiles and Compose for dev and prod, the GitHub Actions workflow, a container registry, secrets management, VM configuration (users, SSH keys, deploy script, Compose files) and automatic deployment on the `prod` branch. Its scope matches the other Major DevOps modules of the subject.
- **How**: see [CI/CD](#cicd).

### Advanced 3D graphics (Major)
- Why: Aura is an aura duel, so we wanted players to feel it: an arena with a crowd and animated characters that react to every combo turns a card game into a show.
- How: a Three.js scene behind the game (`components/arena`): ring, stands, crowd and dancers, and the players' characters. Characters are GLTF models animated with `AnimationMixer` and react to the game (combos trigger their animations). The crowd uses `InstancedMesh` to stay smooth, and the look comes from toon materials with outlines, a shader tweak (`onBeforeCompile`) and shadows.

### Complete web-based game
- Why: Aura is the heart of the project: an original 1v1 card game where players score with poker hands over 5 rounds.
- How: the rules live in `apps/engine` (pure TypeScript, tested with Vitest): seeded deck, hand detection and scoring. The same engine runs on the server for online matches and in the browser for local matches. Clear win condition: highest total after 5 rounds. Rules are on the `/rules` page.

### Allow users to interact with other users
- Why: a duel game is social: players want to find their friends, see their profile and talk during a match.
- How: in-game chat over socket.io (game members only, checked on the server); profile page; friends system (search by nickname, send / accept / refuse requests, friends list, remove).

### Standard user management
- Why: every player needs an account they control (US01, US04 in our backlog).
- How: profile update (nickname, password), avatar upload with a default avatar, friends with their online status, profile page.

### Game statistics and match history
- Why: a duel only matters if it leaves a trace: players want to see their results and compare themselves with the others.
- How: when a match ends, the server writes each player's result (`games_users.result`) in the same transaction as the end of the game. `GET /api/v1/account/stats` computes the totals, the 3 latest matches and the leaderboard (top 3 by wins, plus the current player's rank) in SQL. The `/score` page shows them with achievements unlocked at 1, 10 and 50 matches.

### ORM for the database
- Why: Lucid is AdonisJS's own ORM: models, relations, migrations and query builder come with the framework.
- How: every table has a Lucid model and a migration in `apps/backend/database/migrations`; relations (`hasMany`, `belongsTo`, many-to-many through `games_users`) are declared on the models.

### Custom-made design system
- Why: the same buttons, panels, dialogs and messages appeared on many pages and drifted apart. One set of components keeps the look of Aura consistent and makes each new page faster to build.
- How: see [Design system](#design-system).

### Support for additional browsers
- Why: players use different browsers; the game must work for all of them.
- How: tested on Chrome, Firefox and Safari. TODO: browser-specific limitations, if any.

## Design system

Built from the Figma mockups, on Tailwind CSS 4 tokens (`src/index.css`) and Base UI for accessible behavior (focus, keyboard, ARIA).

**Color palette**

| Token | Value | Use |
| --- | --- | --- |
| `red-custom` | `oklch(72.5% 0.208 345.2)` | errors, opponent, badges |
| `blue-custom` | `oklch(79.5% 0.126 224.3)` | the player, chat |
| `yellow-custom` | `oklch(96.2% 0.208 108.9)` | titles, focus rings, highlights |
| `dark-custom` | `oklch(0.1776 0 0)` | panels and backgrounds |

**Typography**: Inter (`font-sans`, text), Bebas Neue (`font-display`, titles and buttons), Cinzel (`font-tarot`, card numerals and titles).

**Icons**: lucide-react.

**Components** (`apps/frontend/src/components/ui`)

| Component | Role |
| --- | --- |
| `Button` | every button, with variants (`default`, `alternative`, `game`, `link`...) and sizes (`game`, `big`, `icon`...) |
| `Input` | labelled form field with validation messages (TanStack Form) |
| `Alert` | inline message, announced to screen readers; tones `error`, `error-contrast`, `error-on-color`, `info` |
| `Avatar` | round user picture with initials fallback; sizes `sm` to `xl` |
| `Badge` | small counter pill (unread chat messages) |
| `Panel` | dark game panel (lobby, score, end of match) |
| `Surface` | translucent block of the auth and account pages |
| `Dialog` | modal with title, description and close button (Base UI) |
| `OtpInput` | one box per character for 2FA codes, auto-submit (Base UI) |
| `Switch` | on / off toggle (Base UI) |
| `Separator` | divider between sections (Base UI) |
| `Loading` | spinner with a status message |
| `Logo` | animated 3D logo card |

Shared styles live as classes in `src/index.css` (`@layer components`: `.panel`, `.surface`, `.menu-item`, `.text-link`...). An ESLint rule forbids className constants in TypeScript, so a style has one source.

## Individual Contributions

### Alice (althorel)
- Product Owner / Project Manager: backlog and user stories (acceptance criteria, business rules, MoSCoW priorities) on Miro, weekly meetings, decisions on which modules to take.
- Design: Figma mockups of the whole project.
- Database: first version of all models and migrations.
- Friends system, backend and frontend: migration, validator, transformers, controller, API routes and pages.
- Challenges: 
    - Keeping the backlog aligned with what was actually implemented, adapting priorities and user stories as technical constraints and team progress evolved.
    - Understanding the different parts of the project, particularly database structure, backend logic and frontend integration, while learning new technologies along the way.
    - Making architectural and scope decisions as a team, ensuring that the features selected were realistic within the available time.

### Tim (tibras)
- Game design: the concept of Aura, its rules and the rules page.
- Game engine (`apps/engine`): deck, hand detection, scoring, the single source of truth for checking hands, with its tests.
- Card design: tarot-style cards rendered in SVG.
- Game interface: game home screen (create / join by code), hand selection, score drawer, local match, socket placeholders for the online game.
- 3D arena (Three.js): scene, ring, crowd and dancers, animated characters reacting to the game.
- Challenges:
    - Rules, design and gameplay
    - Game displayed in 2 parts, 2D and 3D, how to link them
    - How to use different tools to build it

### Leo (lclement)
- Authentication backend: sign up and log in, nickname instead of full name, password change, 2FA register and login.
- Profile backend: profile update, default avatar.
- Lobby API: core lobby endpoints, concurrency-safe matchmaking and invite-code join, `games` table changes for lobby, games and turns.
- Game lifecycle API: ready, start, reconnect and forfeit endpoints, with Swagger (JSDoc) annotations.
- Users: online status, statistics page (`/score`): win/loss/draw totals, match history, achievements and leaderboard, backend and frontend.
- Legal content: Terms of Service and Privacy Policy, Terms of Service page (`/cgu`).
- Challenges:
    - (2FA) Prevent users full access before completing TOTP verification.
    - Lobby concurrency, prevent race conditions.
    - Handle disconnects cases, reconnection, forfeit.

### Aissam (alamjada)
- Base architecture: monorepo setup (AdonisJS + React), Docker and Docker Compose (dev and prod), Caddy, Makefile.
- CI/CD: GitHub Actions pipeline (lint, typecheck, build), image publishing to GHCR and automatic deployment to the Azure VM.
- Frontend authentication: home page, sign up, log in, profile and security pages, auth store.
- 2FA: activation and deactivation, QR code, 2FA login flow, rate-limit handling.
- WebSockets: socket.io setup, in-game chat (server-side checks, chat popover with unread badge).
- Online game: contributed to the 1v1 online game over WebSockets.
- Code quality: Swagger docs for API routes, kebab-case file names enforced by ESLint, frontend refactor (one way to style buttons and panels), documentation (README, git workflow, CI/CD).
- Team: merged PRs and resolved conflicts, implemented missing modules.
- Challenges: setting up 2FA on the frontend. Activation takes several steps: generate a secret, show the QR code, confirm with a first code, then reload the user so the toggle shows the new state. Login becomes two steps: password, then a temporary token plus the code. I split the flow into small states (toggle: active / disabled / loading, dialog open or closed), handled every API error, cleared the auth store when the temporary token was refused or rate-limited, and finally shared one OTP dialog between the login and security pages.

## Resources

- [React](https://react.dev/) · [Vite](https://vite.dev/) · [React Router](https://reactrouter.com/) · [Zustand](https://zustand.docs.pmnd.rs/) · [Tailwind CSS](https://tailwindcss.com/docs) · [Base UI](https://base-ui.com/react/overview/quick-start) · [shadcn/ui](https://ui.shadcn.com/) (inspiration for our UI components)
- [AdonisJS](https://docs.adonisjs.com/) · [Lucid ORM](https://lucid.adonisjs.com/) · [VineJS](https://vinejs.dev/) · [Tuyau](https://tuyau.julr.dev/)
- [socket.io](https://socket.io/docs/v4/) · [Three.js](https://threejs.org/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/) · [Docker Compose](https://docs.docker.com/compose/) · [Caddy](https://caddyserver.com/docs/) · [GitHub Actions](https://docs.github.com/actions)
- [RFC 6238 (TOTP)](https://datatracker.ietf.org/doc/html/rfc6238) · [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

### Use of AI

**Aissam (alamjada)**: Claude Code.
- Documentation: writing and updating the README, the API conventions and the CI/CD docs.
- Debugging: understanding TypeScript errors and why a check fails, tracking down bugs.
- CI/CD: help setting up the GitHub Actions workflow and the deployment.
- Long, repetitive tasks: refactors across many files (e.g. one way to style buttons and panels), adding tests.
- Review: testing some features and looking for security flaws.
- Honest note: large AI-generated changes (refactors, legal pages, documentation) were checked with lint, typecheck, build and manual tests, but not always read line by line before being committed. I can explain them after re-reading the code.

**Alice (althorel)**: ChatGPT
- Product management: keeping the backlog, user stories and priorities aligned with the actual development, using AI to help structure requirements and clarify technical decisions.
- Design: using AI as a support tool to explore ideas, improve workflows and translate Figma mockups into frontend components.
- Development: leveraging AI to understand unfamiliar technologies, explore implementation approaches, debug issues and accelerate frontend/backend development.

**Leo (lclement)**: Gemini
- Documentation : write JSDoc route annotations
- Codebase exploration : understanding code implementations to integrate new features
- Review : check possible concurrency and missed edge cases

**Tim (tibras)**: Claude Code
- Documentation : Making a huge library of knowledge to understand how to use each framework / tech
- Refacto : Removing parts that weren't useful anymore due to changes of ideas
- Design : Having all the complicated formulas linked to displaying 3D and 2D assets in a correct manner, Designing 3D / 2D assets.
- Review : Creating tests that would fit, Advices to have a more articulated code

Every member understands the code of their part and can explain it during the evaluation.

## Known limitations

- The VM runs a copy of `compose.prod.yaml` that the deploy does not sync: when it changes, it must be copied by hand. The deploy job could copy it over SSH before `docker compose up`; not done yet.
- The 3D arena needs WebGL: without it, the game runs without the 3D scene.

## Credits

Music: **vandalorum**, "Hiphop / Old School / Chill Themes" ([OpenGameArt](https://opengameart.org/content/hiphop-old-school-chill-themes)), licensed [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/). Dance tracks are 12-second excerpts with fades; all files are re-encoded and leveled. Details: `apps/frontend/public/audio/CREDITS.md`.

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

### run the whole app (docker)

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

#### compose files

| file | use |
| --- | --- |
| `compose.yaml` | local : builds and runs the whole app |
| `compose.prod.yaml` | production : images published to GHCR, `.env` files required |
| `compose.dev.yaml` | development : Postgres only, for `npm run dev` |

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
| push on `feature/**`, `test` | ✅ (shown as a check on the PR) | — |
| push on `prod` (merged PR) | ✅ | ✅ if `build-app` passes |

- `build-app` : `npm ci`, lint, typecheck, build on Node 24
- concurrency : one run per branch, newer runs cancel older ones, except on `prod` where deploys queue
- `deploy` :
  1. login to GHCR, build and push the `caddy` and `backend` images
  2. SSH to the VM as a dedicated user whose key can only run the deploy script: the key has a forced `command=` in `authorized_keys`, the user has a locked password, no `sudo` and no `docker` group, and sudoers only allows that one script, without arguments
  3. the script pulls the images, runs `docker compose up -d --no-build --wait` and prunes old images

Repo secrets : `TOKEN_WRITE_PACKAGE`, `SSH_PRIVATE_KEY`, `SSH_USER`, `VPS_ADDRESS`, `KNOWN_HOSTS`.

Known limitation : the VM runs a copy of `compose.prod.yaml`, named `compose.yaml` there. The deploy does not sync it : copy it by hand when it changes.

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
