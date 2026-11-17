# CI/CD : état actuel et prochaines étapes

## Où on en est

- **Branches** : `feature/**` → PR vers `test` → PR vers `prod` (merge commit). `main` reste la base.
- **CI** (`.github/workflows/main.yml`, job `build-app`) : `npm ci`, lint, typecheck, build, sur Node 24 et 26 (`fail-fast: false`).
  - Se déclenche sur un push vers `main`, `feature/**`, `test` ou `prod`, et sur une PR vers `test` ou `prod`.
  - `concurrency` : groupe `workflow + (head_ref || ref_name)`. Les runs en cours sont annulés, sauf sur `prod`.
- **CD** (job `deploy`, `needs: build-app`, uniquement sur un push vers `prod`) :
  1. `docker login` sur GHCR (secret `TOKEN_WRITE_PACKAGE`, scope `write:packages`) ;
  2. checkout, puis copie des `.env.example` pour que Compose accepte de lire la config ;
  3. `docker compose build`, puis `push` vers `ghcr.io/aissam-salman/*` ;
  4. `ssh` vers la VM avec l'utilisateur `bilbon` (secrets `SSH_PRIVATE_KEY`, `SSH_USER`, `VPS_ADDRESS`, `KNOWN_HOSTS`).
- **VM** :
  - `bilbon` a bash comme shell, un mot de passe verrouillé, et ni groupe `sudo` ni groupe `docker` ;
  - `authorized_keys` : `restrict,command="sudo /usr/local/bin/gg"`. La clé ne peut lancer que ce script ;
  - sudoers : `bilbon ALL=(root) NOPASSWD: /usr/local/bin/gg ""`. Seulement ce script, sans argument ;
  - `gg` (root, `700`) : `DOCKER_CONFIG` vers le login `read:packages` d'azureuser, puis `pull`, `up -d --no-build --wait` et `image prune -f`.

## Limite actuelle

`compose.yaml` n'est **pas** mis à jour par le deploy. La VM utilise sa propre copie, dans `~azureuser/transcendence`. Si on modifie un service, un port ou un volume dans le repo, il faut le recopier à la main sur la VM.

`scp` avec `bilbon` est impossible : le `command=` forcé remplace toute commande, y compris celle qu'utilise `scp`.

## Option retenue : la VM récupère compose.yaml via git

Idée : la VM garde un clone du repo sur la branche `prod`, et `gg` le met à jour avant le `pull`. La seule source de vérité devient ce qui a été mergé dans `prod`.

### 1. Deploy key (lecture seule)

- [ ] Sur la VM, en `azureuser` : générer une paire `ed25519` dédiée, sans passphrase, avec un nom explicite.
- [ ] **Alice** : dans le repo, *Settings > Deploy keys > Add deploy key*, coller la clé **publique** et **ne pas** cocher *Allow write access*.
- [ ] Dans `~azureuser/.ssh/config` : un bloc `Host github.com` avec `IdentityFile`, qui pointe vers cette clé, et `IdentitiesOnly yes`.
- [ ] Test : `ssh -T git@github.com`. La réponse doit citer le **repo**, pas un nom d'utilisateur.

### 2. Clone sur la VM

- [ ] Cloner le repo **en `azureuser`**, en SSH (`git@github.com:...`), dans un **nouveau** dossier. On ne peut pas cloner dans `~/transcendence`, qui n'est pas vide.
- [ ] Se placer sur la branche `prod`.
- [ ] Déplacer `.env` et `apps/backend/.env` de l'ancien dossier vers le clone. Ils sont dans le `.gitignore`, donc git n'y touchera pas.
- [ ] Une fois que tout marche, archiver puis supprimer l'ancien dossier.

### 3. Adapter gg

- [ ] Le `cd` doit pointer vers le nouveau dossier.
- [ ] Mettre à jour le code **avant** le `pull` Docker :
  - lancer git **en tant qu'azureuser** (`sudo -u azureuser ...` dans le script). Lancé en root dans un dossier appartenant à azureuser, git refuse avec une erreur `dubious ownership` ;
  - préférer `fetch` puis `reset --hard origin/prod` à `pull`, pour ne jamais tomber sur un merge ou un conflit en prod.
- [ ] Tester à la main : `sudo gg` depuis azureuser.
- [ ] Tester de bout en bout : feature → test → prod, et vérifier qu'une modification de `compose.yaml` arrive bien sur la VM.

### Pourquoi pas les autres options

- **2ᵉ clé SSH pour copier des fichiers** : plus de secrets, et une clé qui peut écrire sur la VM.
- **Envoyer compose.yaml sur l'entrée standard de ssh** : celui qui a la clé peut faire tourner n'importe quel compose en root, donc monter `/` et avoir un accès root complet.
- **Token classic avec le scope `repo` sur la VM** : il ouvre tous les repos privés du compte, c'est beaucoup trop large.

## Autres améliorations CI/CD (par priorité)

1. **Rollback** : les images n'ont que le tag `latest`. Il faudrait aussi les taguer avec le hash du commit (`github.sha`) pour pouvoir revenir à la version précédente.
2. **Healthcheck backend** : il n'a pas de `start_period`. Les migrations et la RAM limitée (1 Go) peuvent faire échouer `--wait` alors que l'app finit par démarrer.
3. **Tests en CI** : `npm test` est commenté. Il faudra un service Postgres dans le job, plus un `.env` de test.
4. **Cache de build Docker** dans le job `deploy`, pour accélérer les builds.
5. **README** : décrire le flux de branches et le deploy pour l'équipe.

## Points ouverts hors CI/CD

- Le `.env.example` à la racine contient un `APP_KEY` non vide, commité dans le repo.
- Azure : mettre une alerte de budget sur le crédit étudiant.
- Azure : le timeout d'inactivité de 4 minutes peut couper les WebSockets.
