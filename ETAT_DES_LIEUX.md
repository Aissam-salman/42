# État des lieux — Transcendence (Aura)

> Rédigé le 04/12/2026 sur la branche `feature/home-screen` (issue de `TestTim`).
> Équipe : Alice, Tim, Leo, Aissam. Jeu : « Aura », un poker en duel où l'on marque des points
> avec des mains de poker, en 5 manches.

---

## 1. Vue d'ensemble

| Couche | Techno | Dossier |
|---|---|---|
| Front | React 19 + Vite, React Router, Zustand, Tuyau (client HTTP typé), Tailwind 4, socket.io-client | `apps/frontend` |
| Back | AdonisJS (mode API), Lucid (ORM), socket.io, auth par token | `apps/backend` |
| Moteur de jeu | TypeScript pur, sans React, testé avec Vitest | `apps/engine` |
| Types partagés | contrat du WebSocket | `apps/types` |
| Base | PostgreSQL 18 | Docker |
| Prod | Caddy (reverse proxy + front buildé), images GHCR, VM Azure | `compose.yaml`, `docker_config/` |

Monorepo npm workspaces (`apps/*`) + Turborepo : `npm run dev | build | test | lint | typecheck`.

**Lancer en dev** (détail dans `README.md`) :
```sh
npm install
docker compose -f compose.dev.yaml up -d     # Postgres seul, sur 127.0.0.1:5432
cd apps/backend && node ace migration:run && cd ../..
npm run dev                                   # back :3333, front :5173
```
Si `POST /games` répond « column player_status does not exist », il manque la migration
`1795029833610_alter_games_table` : relancer `node ace migration:run`.

---

## 2. Qui parle à qui, et quand

```
Navigateur (React)
  │  HTTP  /api/v1/*   Tuyau + « Authorization: Bearer oat_… »   → actions ponctuelles
  │  WS    socket.io   room:join, message:send / message:new      → chat de test uniquement
  ▼
Caddy (prod) ──► AdonisJS ──Lucid (SQL)──► PostgreSQL
                    │
                    └─ apps/engine : déclaré en dépendance, jamais importé côté back (à faire)
```

| Moment | Qui | Quoi transite |
|---|---|---|
| Inscription / connexion | front → `POST /auth/signup`, `/auth/login` | email, mot de passe → `{ user, token }` |
| Chaque requête | front → back | en-tête `Bearer <token>` (ajouté par `lib/client.ts`) |
| Démarrage du site | `root-layout.tsx` → `GET /account/me` | vérifie le token stocké, charge l'utilisateur |
| Créer une partie | écran `/game` → `POST /games` `{ isPrivate: true, min 2, max 2 }` | → partie `WAITING` + `inviteCode` (12 hex, 24 h) |
| Rejoindre | `/game` → `POST /games/join` `{ inviteCode }` | → la partie et ses joueurs |
| Attente | `/game` → `GET /games/:id` toutes les 3 s | liste des joueurs (le socket remplacera ce sondage) |
| Partie | **100 % locale** : `useReducer(matchReducer)` dans le navigateur | rien ne part au serveur aujourd'hui |
| Chat | `/ws` → socket.io | pseudo libre, salle libre, rien n'est sauvegardé |

---

## 3. Front (`apps/frontend/src`)

### Routes (`routes.tsx`)
- Publiques : `/` (accueil du site), `/rules`, `/login`, `/signup`, `/language`, `/cgu`, `/contact`.
- Derrière `AuthLayout` (redirige vers `/login` si non connecté) : `/game`, `/account`, `/ws`.
- `RootLayout` pose le header et le décor dégradé `background_home` sur toutes les pages.

### Auth
- `stores/auth-store.ts` : seul store Zustand (`status`, `token`, `user`), le token est persisté
  dans `localStorage` sous la clé `auth_token`.
- `lib/api.ts` : `signin`, `register`, `getCurrentUserWithToken`, `updateUser` (`.safe()` rend
  `[réponse, erreur]`).
- 2FA gérée côté back (voir § 5) ; pas encore d'écran pour la saisir côté front sur cette branche.

### `/game` : écran d'accueil du jeu (nouveau)
- `pages/game.tsx` bascule entre `GameHome` (en ligne) et `LocalMatch` (deux joueurs, même écran).
- `components/lobby/game-home.tsx` : « Créer une partie », « Rejoindre une partie », « Reprendre ma
  partie » si on est déjà dans un lobby en attente (`GET /games/active`), lien « Partie locale ».
- `components/lobby/join-form.tsx` : saisie du code ; erreurs traduites selon le statut HTTP
  (404 inconnu, 410 expiré, 409 complet / lancé / déjà dans une partie, 422 format).
- `components/lobby/waiting-room.tsx` : code en grand, « Copier le code », « Copier le lien
  d'invitation » (`/game?code=XXXX`, qui ouvre « Rejoindre » avec le code rempli), joueurs, Quitter.
- Appels HTTP du lobby : `components/game/games-api.ts`.
- **Inviter un ami précis n'est pas possible** : pas de système d'amis, pas de notifications, et le
  socket n'est ni authentifié ni lié aux parties. Le lien d'invitation en tient lieu.

### Le jeu local (`components/game/*`)
```
LocalMatch (useReducer(matchReducer))
└─ MatchTable ── l'écran se déduit de l'état : waitingForPlayer → playing → showingPlay → roundSummary
   ├─ Hud ─ PlayerScoreBar ×2       (total, défausses, manche, chrono)
   ├─ ScoreDrawer                    (bande « SCORES » sur le bord gauche → tableau M1…M5 + total)
   ├─ ScorePanel | RoundSummary      (calcul de la main posée | bilan de la manche)
   └─ HandWithActions ─ Card ─ CardFace   (sélection, tris, Défausser, Poser)
```
- Boucle : clic → `dispatch({ type, player })` → `matchReducer` (moteur) → nouvel état → rendu.
- Le chrono (`use-turn-timer.ts`) envoie `timeout` quand les 45 s sont écoulées.
- Un seul écran : « C'est parti » entre deux tours pour que l'autre joueur ne voie pas la main.
- Plus d'aperçu du score pendant la sélection : le calcul n'apparaît qu'une fois la main posée.
- **Tous les modèles du jeu** sont dans `components/game/models.ts` (types du moteur réexportés,
  props de chaque composant, types du lobby).
- Libellés et couleurs : `labels.ts`, `players.ts`, `styles.ts`, `format.ts`.

### Styles
- Tailwind 4, tokens dans `index.css` : `red-custom`, `blue-custom`, `yellow-custom`, `dark-custom`,
  polices Inter / Bebas Neue (`font-display`) / Cinzel (`font-tarot`).
- Décors : `.background_home` (dégradé bleu → rose), `.background_split` (diagonale bleu | jaune |
  rouge), `.shadow_custom`, `.rr`. Boutons : `components/ui/button.tsx` (variantes `cva`).

---

## 4. Moteur (`apps/engine/src`)

- Package `@api-starter-kit/engine`, importé en TS brut (`exports: ./src/index.ts`), sans build.
- `types.ts` : `Card`, `SuitId`, `Rank`, `HandId`, `ScoreStep`, `ScoreResult`, et désormais
  `PlayerId`, `PlayerState`, `MatchState`, `MatchAction`.
- `rules.ts` : constantes fixes.
  - `GAME = { rounds: 5, turnSeconds: 45, handSize: 8, maxSelected: 5, maxDiscards: 5 }`.
  - `HAND_POINTS` (carte haute 0 … quinte flush 100), `RANK_POINTS` (2–10 = valeur, J/Q/K = 10, A = 11).
- `deck.ts` : paquet de 52, RNG à graine (`seededRandom`), `shuffle`, `sortHand`.
- `hands.ts` : `detectHand` → la meilleure main et les cartes qui comptent.
- `score.ts` : `scoreHand` → base de la main + points des cartes qui comptent. Pas de multiplicateur.
- `match.ts` : `newMatch(seed)`, `matchReducer`, `totalScore`, `isMatchOver`, `getWinner`,
  `leadingPlayer`, `canPlay`, `canDiscard`, `discardsLeft`, `selectedCards`.
  - Un paquet par joueur pour tout le match ; les cartes non posées restent en main d'une manche
    à l'autre, la pioche complète jusqu'à 8.
  - 5 défausses pour tout le match.
  - 2 joueurs qui jouent **en même temps** (le front les fait jouer l'un après l'autre).
- Tests : 34 (`npm test -w @api-starter-kit/engine`), **pas lancés en CI**.

---

## 5. Back (`apps/backend`)

### Routes (préfixe `/api/v1`, réponses enveloppées dans `{ data }`)
| Groupe | Routes | Garde |
|---|---|---|
| Auth | `POST /auth/signup`, `POST /auth/login`, `POST /auth/login/verify` (2FA) | aucune / token 2FA |
| Compte | `GET /account/me`, `POST /account/avatar`, `PATCH /account/profile`, `PATCH /account/password`, `POST /account/logout`, `POST /account/2fa/generate`, `POST /account/2fa/enable` | `auth` + accès complet |
| Parties | `POST /games`, `GET /games`, `GET /games/active`, `POST /games/matchmake`, `POST /games/join`, `GET /games/:id`, `POST /games/:id/{leave,ready,start,reconnect,forfeit}` | `auth` + accès complet |
| Divers | `GET /card` (placeholder), `/swagger`, `/docs` (hors prod) | aucune |

### Auth
- Tokens opaques `oat_…` sans expiration (garde `api`). Avec la 2FA (TOTP, `otplib`), le login rend
  d'abord un token de 5 min limité à `2fa:verify`, échangé ensuite contre un token complet.
- Avatars enregistrés dans `public/avatars`, avatar par défaut servi depuis `/uploads/avatars/`.

### Lobby et cycle de vie (`app/services/`)
- Statuts de partie : `WAITING → IN_PROGRESS → FINISHED | CANCELLED`.
- Statuts de joueur : `JOINED ⇄ READY → PLAYING → DISCONNECTED | LEFT`.
- Limites : 2 à 4 joueurs, code d'invitation valable 24 h, reconnexion possible pendant 60 s.
- Une seule partie active par utilisateur (409 sinon). Toutes les écritures se font en transaction
  avec verrou de ligne.
- `matchmake` : rejoint le plus ancien lobby public non plein, sinon en crée un (2–4).
- `start` : réservé à l'hôte, tous les autres prêts ; tire l'ordre de passage au hasard.
- `leave` (en attente seulement) supprime la ligne du joueur ; l'hôte passe au suivant ; lobby vide
  → supprimé.
- `forfeit` / `reconnect` : le dernier joueur restant gagne (`winner_id`).

### WebSocket (`start/ws.ts`, `app/services/realtime.ts`)
- Contrat : `apps/types/ws_contract.ts`.
  - Client → serveur : `room:join(room, name, ack)`, `message:send(text, ack)`.
  - Serveur → client : `message:new`, `room:user-joined`, `room:user-left`.
- Aucune authentification à la connexion, pseudo libre, salles libres (4 max), rien en base.
  Ne sert qu'au chat de test `/ws`.

### Base de données
| Table | Utilisée ? | Colonnes clés |
|---|---|---|
| `users` | oui | nickname, email, password, avatar_url, two_factor_secret, is_two_factor_enabled |
| `auth_access_tokens` | oui | tokens |
| `games` | oui | status, host_id, is_private, min/max_players, invite_code, invite_expires_at, current_turn_user_id, winner_id, state_version, started_at, finished_at |
| `games_users` | oui | game_id, user_id, score (toujours 0), turn_order, player_status, disconnected_at |
| `cards`, `families`, `games_cards` | non | le paquet vient du moteur |
| `rooms`, `messages` | non | le chat n'est pas sauvegardé |
| `friends` | non | ni modèle, ni route |

### Tests
- Aucun test back (`tests/` ne contient que `bootstrap.ts`). Seul le moteur a des tests.

---

## 6. Infra et CI/CD
- `compose.yaml` : `caddy` (80/443, sert le front, relaie `/api/v1/*`), `backend` (3333, migrations
  au démarrage si `MIGRATE=true`), `db` (réseau interne).
- CI GitHub Actions (`.github/workflows/main.yml`) : lint, typecheck, build sur Node 24 et 26 ;
  `npm test` est commenté.
- Push sur `prod` → images GHCR → déploiement SSH sur la VM (détail et pistes dans
  `last_option_plus_cicd_upgrade.md`).
- Flux git : `feature/<nom>` → PR vers `test` → PR vers `prod`.
- Une `APP_KEY` non vide est commitée dans `.env.example` (racine) : à remplacer par un exemple vide.

## 7. Sur `origin/test`, absent de cette branche
8 commits de l'équipe (2FA et profil) :
- `POST /account/2fa/disable` ;
- `DELETE /account` ;
- `isTwoFactorEnabled` dans la réponse utilisateur ;
- écrans de profil / 2FA.

À ramener par `git merge origin/test` avant la PR.

---

## 8. Ce qui reste à implémenter

Par ordre de dépendance :

1. **Socket authentifié** : token vérifié à la connexion (`io.use`), pseudo tiré de l'utilisateur.
2. **Salles = parties** : une salle socket par `game.id`. Événements à créer :
   - joueur arrivé / parti / prêt ;
   - partie lancée (avec le seed) ;
   - main posée, score de la main ;
   - fin de manche, fin de match.
3. **Colonne `seed`** sur `games`, tirée au `start`.
4. **Moteur côté serveur** : le back applique `matchReducer` aux actions reçues ; c'est lui qui fait
   foi pour les scores.
5. **Accorder moteur et lobby** :
   - le moteur gère 2 joueurs qui jouent en même temps ;
   - le lobby accepte 2 à 4 joueurs et prévoit un tour par tour (`currentTurnUserId`).
6. **Écrire les résultats** : `games_users.score` et `games.winner_id` (via `finishGame`).
7. **Brancher les services orphelins** : `markDisconnected` (sur `disconnect` du socket),
   `expireDisconnectedPlayer`, `advanceTurn`, `finishGame`, `cancelGame`. Sans `markDisconnected`,
   la reconnexion de 60 s n'est jamais atteinte.
8. **Front en ligne** :
   - bouton « Prêt » / « Lancer » dans la salle d'attente ;
   - table de jeu alimentée par le socket (les `//// ESPACE POUR SOCKET ////` indiquent où).
9. Garder `?code=` à travers la connexion : sinon un invité déconnecté perd le code du lien
   (voir § 9).
10. Rejoindre un lobby public par son id (aujourd'hui seulement via `matchmake`).
11. Amis et invitations ciblées (table `friends` sans modèle ni route).
12. Chat sauvegardé (`rooms`, `messages`) et authentifié.
13. Pages vides : règles, CGU, contact, langues.
14. Tests du back, et `npm test` réactivé en CI.

### Espaces réservés au socket dans le code
Recherche : `grep -rn "ESPACE POUR SOCKET" apps/frontend/src`

| Fichier | Ce qui arrivera |
|---|---|
| `components/game/local-match.tsx` | l'état du match vient du serveur (seed, actions adverses) |
| `components/game/match-table.tsx` (`playSelection`) | envoyer la main, récupérer le score de chaque main |
| `components/game/match-table.tsx` (totaux) | score total, gagnant / perdant |
| `components/game/match-table.tsx` (bannière de fin) | annonce du vainqueur |
| `components/game/round-results.tsx` (`RoundSummary`) | scores de la manche et son gagnant |
| `components/lobby/waiting-room.tsx` | joueur arrivé / parti, lancement du match |

## 9. Bugs connus (signalés, non corrigés)

- **Liens du site** :
  - `home.tsx:55` et `:61` : « Langues » et « Contact » mènent à `/rules`.
  - `login.tsx:112` : « S'inscrire » mène à `/login` au lieu de `/signup`.
  - `login.tsx:94` : `<Link>` vide.
- **`Makefile`** : la cible `local` est définie deux fois (l. 3 et 25) ; `.PHONY` cite
  `run-docker`, mais la cible s'appelle `run-docker-full`.
- **Relations Lucid fausses**, elles plantent si on s'en sert :
  - `user.ts:16` : `hasOne(Game)`, alors que `games` n'a pas de `user_id` ;
  - `user.ts:19` : `hasMany(User)` pour les amis ;
  - `card.ts:12` : `hasMany(Game)` ;
  - `room.ts:8` : `hasOne(Game)` au lieu de `belongsTo`.
- **Lien d'invitation et connexion** : un invité non connecté perd le code.
  - `auth-layout.tsx:7` redirige vers `/login` sans garder `?code=…`.
  - `login.tsx` renvoie ensuite toujours vers `/game`.
  - En attendant, l'invité peut taper le code, affiché en grand dans la salle d'attente.
- **Avatars** : les avatars envoyés vont dans `public/avatars`, l'avatar par défaut est servi
  depuis `/uploads/avatars/`.

---

## 10. Suggestions

### Amélioration (simplifier)
- **Compteur de défausses affiché deux fois** : dans le HUD (`hud.tsx:76`) et à côté de
  « Défausser » (`hand-with-actions.tsx`). En garder un seul.
- **Tables mortes** : `cards`, `families` et `games_cards` doublonnent le paquet du moteur, et
  `GET /card` est un placeholder.
  - Les supprimer, ou décider qu'elles serviront aux cartes illustrées.
  - Aujourd'hui, elles brouillent le schéma.
- **Branche probablement inatteignable dans `addOrRejoinSlot`** (`lobby_service.ts`) : elle
  réutilise une ligne `LEFT` quand on rejoint un lobby en attente.
  - On ne passe `LEFT` que par `forfeit`, donc dans une partie lancée.
  - `leave` supprime la ligne au lieu de la marquer `LEFT`.
  - Une partie lancée ne revient jamais en `WAITING`.

  À confirmer avec l'auteur avant de retirer cette branche.

### Refactorisation (clarifier)
- **`lib/api.ts` importe des types depuis les pages** (`pages/auth/*`) : dépendance à l'envers.
  - `updateUser` est à la fois une interface (`profil.tsx`) et une fonction (`lib/api.ts`).
  - Les interfaces sont en minuscules (`loginUser`, `createUser`).
- **Relations Lucid fausses** (§ 9) : les corriger avant que quelqu'un ne s'en serve.
- **Le moteur n'a ni `tsconfig` ni typecheck propre**, il n'est vérifié qu'à travers le
  `tsc -b` du front. Et ses tests ne tournent pas en CI.
- **Langue de l'interface** : du français et de l'anglais mélangés (« Logout », « login »,
  messages d'erreur, `index.html` en `lang="en"` avec le titre « Battle »).

### Nouveautés
- **Partie rapide** : `POST /games/matchmake` existe déjà côté back ; un bouton suffit, une fois
  le moteur passé à plus de 2 joueurs (ou le matchmaking limité à 2).
- **Revanche en un clic** à la fin d'un match en ligne : recréer un lobby avec les deux mêmes
  joueurs, sans repartager de code.
- **Page des règles générée** depuis `HAND_POINTS` et `RANK_POINTS` : elle ne pourra jamais
  contredire le moteur. Elle remplit aussi `/rules`, vide aujourd'hui.
- **Entraînement contre un bot local** : le moteur tourne déjà dans le navigateur. Un bot qui
  choisit la meilleure main (`detectHand` sur les combinaisons) permet de jouer seul et sans compte.
- **Historique et statistiques sur le profil** une fois `games_users.score` et `winner_id`
  remplis : parties jouées, victoires, meilleure main.
