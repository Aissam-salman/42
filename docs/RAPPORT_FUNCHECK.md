# Rapport funcheck — minishell

> **Outil :** funcheck v1.1.5  
> **Binaire :** `./minishell`  
> **Date :** 23 février 2026  
> **Fonctions testées :** `malloc`, `calloc`, `realloc`, `open`, `read`, `write`, `dup`, `dup2`, `pipe`, `fork`, `execve`

---

## Résumé global

| Suite de tests | Commandes injectées | Fonctions détectées | Tests exécutés | Crashs |
|---|---|---|---|---|
| Builtins | `echo`, `pwd`, `env`, `export`, `unset`, `cd`, `exit` | 369 | 369 | **2** |
| Pipes | `ls \| grep`, `echo \| cat -e`, `ls \| wc -l` | 345 | 345 | **2** |
| Redirections | `>`, `<`, `>>` | 357 | 357 | **2** |
| Expansion de variables & guillemets | `"$HOME"`, `"$?"`, `$USER` | 343 | 343 | **2** |

> Les **2 crashs sont strictement identiques dans toutes les suites** — il s'agit d'un seul et même problème.

---

## Crash identifié — `readline` sans mémoire

### Backtrace

```
Crash  : Segmentation fault (SIGSEGV)
Suites : toutes (builtins, pipes, redirections, expansion)

[calloc] → main (src/main.c:69)
[malloc] → main (src/main.c:69)
```

### Cause

La ligne 69 de `src/main.c` est :

```c
line = readline("Break ?   > ");
```

`readline` utilise `calloc` **puis** `malloc` en interne pour initialiser ses structures. Quand funcheck **force l'échec** de ces allocations dès le premier appel, `readline` se retrouve dans un état incohérent et provoque un segfault sans que votre code ne soit en cause.

### Pourquoi ce n'est pas un bug dans votre code

| Critère | Analyse |
|---|---|
| Origine du crash | **Interne à `readline`**, pas dans votre code |
| Peut-on le corriger ? | Non sans patcher readline ou wrapper `malloc` au niveau système |
| Tous les autres `malloc`/`calloc` de votre code | Correctement protégés — aucun crash fonctionnel |
| Impact en conditions réelles | Nul — le système n'aura jamais 0 octets disponibles au premier appel readline |

---

## Détail par suite

### 1. Builtins — 369 tests, 2 crashs

**Commandes :** `echo hello` · `pwd` · `env` · `export FOO=bar` · `echo $FOO` · `unset FOO` · `cd /tmp` · `cd -` · `exit`

| Fonction | Résultat | Détail |
|---|---|---|
| `calloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `malloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `open`, `read`, `write`, `dup`, `dup2` | ✅ OK | — |
| `pipe`, `fork`, `execve`, `realloc` | ✅ OK | — |

---

### 2. Pipes — 345 tests, 2 crashs

**Commandes :** `ls | grep src` · `echo foo | cat -e` · `ls | wc -l`

| Fonction | Résultat | Détail |
|---|---|---|
| `calloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `malloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `pipe`, `fork`, `execve`, `dup2` | ✅ OK | Gestion robuste des pipes |
| `open`, `read`, `write` | ✅ OK | — |

---

### 3. Redirections — 357 tests, 2 crashs

**Commandes :** `echo test > /tmp/out` · `cat < /tmp/out` · `echo append >> /tmp/out`

| Fonction | Résultat | Détail |
|---|---|---|
| `calloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `malloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `open`, `write`, `read`, `dup2` | ✅ OK | Redirections bien protégées |
| `pipe`, `fork`, `execve` | ✅ OK | — |

---

### 4. Expansion de variables & guillemets — 343 tests, 2 crashs

**Commandes :** `echo "hello world"` · `echo "$HOME"` · `echo "$?"` · `echo $USER`

| Fonction | Résultat | Détail |
|---|---|---|
| `calloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `malloc` | ❌ CRASH (SIGSEGV) | readline interne — `main.c:69` |
| `malloc` (parsing / expansion) | ✅ OK | Allocations internes bien protégées |
| `open`, `read`, `write`, `fork`, `execve` | ✅ OK | — |

---

## Bilan

### ✅ Ce qui fonctionne

- Toutes les allocations **de votre code** (`ft_gc_malloc`, `ft_calloc_gc`, etc.) : correctement protégées.
- **Pipes** : `pipe()`, `fork()`, `dup2()` — aucun crash fonctionnel.
- **Redirections** : `open()`, `read()`, `write()` — aucun crash fonctionnel.
- **Builtins** : `cd`, `export`, `unset`, `env`, `pwd`, `echo`, `exit` — tous résistants.
- **Expansion de variables** — robuste en cas d'échec d'allocation.

### ❌ Ce qui crash

| Fonction | Localisation | Cause |
|---|---|---|
| `calloc` | `main.c:69` | `readline` interne — hors de votre portée |
| `malloc` | `main.c:69` | `readline` interne — hors de votre portée |
