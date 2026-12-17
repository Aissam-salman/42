# Topics

Conceptual topics that span the whole project — data structures, the shell's memory model, testing knowledge, and workflow.

---

## Linked Lists — Generic Pattern

The project uses three separate linked lists: one for environment variables, one for tokens, and one for commands. Naively, each gets its own `_last`, `_add`, `_size`, `_delone` — 12+ near-identical functions.

The generic approach embeds the list node as the **first member** of every struct. Because the node is at offset 0, the address of the struct and the address of the node are identical. This means one set of generic list functions handles all three types with simple casts — no code duplication.

**What to be aware of:**
- The node must be the **first** member. If it's anywhere else, the cast trick breaks and you get undefined behavior.
- When traversing, `->next` becomes `->node.next`. It's more verbose but the trade-off is zero duplicated utility code.
- The `previous` pointer gives backward traversal for free on every list type.
- The `index` field lets you number nodes and access them by position without a dedicated function.

---

## Readline and History

`readline` blocks and reads a full line from the terminal, with line editing (arrow keys, backspace) built in. It returns a newly allocated string that **must be freed** — it is not GC-managed. On Ctrl-D (EOF), it returns NULL.

**What to be aware of:**
- Always check for NULL before doing anything with the returned string.
- Only add non-empty lines to history. Adding empty lines pollutes the up-arrow history.
- `rl_clear_history` must be called at every exit point (including Ctrl-D and the `exit` built-in) to satisfy Valgrind.
- The three readline functions for Ctrl-C handling — `rl_on_new_line`, `rl_replace_line("")`, `rl_redisplay` — must all be called together in the signal handler, in that order, to correctly redisplay the prompt without ghost text.
- Readline's internal allocations will show as "still reachable" in Valgrind. This is normal and not a bug in your code.
- Funcheck crashes that come from readline's internal `calloc`/`malloc` are not your bugs — they happen because funcheck forces allocation failure on the very first call, which corrupts readline's own internal state before your code even runs.

---

## Exit Codes — The Full Picture

Shells communicate success and failure entirely through exit codes. Getting them wrong costs evaluation points.

| Value | Meaning |
|-------|---------|
| 0 | Success |
| 1 | General failure |
| 2 | Misuse / syntax error |
| 126 | File exists but can't be executed (no permission, or is a directory) |
| 127 | Command not found |
| 128 + N | Killed by signal N |
| 130 | Ctrl-C (128 + 2) |
| 131 | Ctrl-\\ (128 + 3) |

**Key rules:**
- `$?` captures the exit code of the **last** command. In a pipeline, that means the rightmost command.
- `$?` must be evaluated at the moment the command line is parsed, not at execution time. `echo $?` should show the status from the *previous* command, not the status of `echo` itself.
- `exit abc` → print error, exit with code 2.
- `exit 1 2` → print error, do **not** exit, set `$?` to 1.
- `exit 999` → modulo 256 wrapping is expected. Handle large numbers without overflow.

---

## 50 Tricky Test Cases to Know

### Quotes
- `echo "hello'world"` → `hello'world`
- `echo 'hello"world'` → `hello"world`
- `echo "hello""world"` → `helloworld`
- `echo '''hello'''` → `hello`
- `echo ""` → empty line
- `echo "hello` → syntax error (unclosed quote)

### Variable Expansion
- `echo $` → `$`
- `echo "$"` → `$`
- `echo $?$?` → `00` (if last was 0)
- `echo $?abc` → `0abc`
- `echo $NONEXISTENT` → empty line
- `echo $USER$HOME` → values concatenated with no separator

### Redirections
- `> outfile` with no command → creates empty file, exits 0
- `< nonexistent` → error message, exits 1
- `echo hello > a > b > c` → `a` and `b` empty, `c` has `hello`
- `> outfile echo hello` → redirection before the command name is valid
- `cat << "EOF"` then `$HOME` then `EOF` → prints `$HOME` literally (quoted delimiter)
- `cat << EOF` then `$HOME` then `EOF` → prints the value of HOME (unquoted delimiter)

### Pipes
- `false | true` → `$?` = 0 (last command wins)
- `true | false` → `$?` = 1
- `cat /dev/urandom | head -c 10` → 10 bytes then stops (SIGPIPE kills `cat`)

### Built-ins
- `cd too many args` → error, exit 1, shell stays
- `export 1INVALID=hello` → error, exit 1
- `export A=1 B=2 C=3` → all three must be set
- `unset PATH` then `ls` → command not found (PATH is gone)
- `exit 42` → shell exits with code 42
- `exit abc` → error message, exits 2
- `exit 1 2` → error, does NOT exit, `$?` = 1
- `echo -n -nnn -n hello` → `hello` with no newline
- `export GHOST=123 | env | grep GHOST` → GHOST should NOT appear (export in pipe runs in subshell)

---

## Git Workflow (Team)

Work on personal branches, never commit directly to `main`. Merge into `main` only via pull requests after review.

**Daily flow:**
1. Pull the latest `main` into your branch before starting.
2. Make small, focused commits with clear messages (`feat:`, `fix:`, `refactor:`).
3. Push your branch, open a PR, wait for review.
4. Address review comments, push again (PR updates automatically).
5. Once approved, merge, then pull `main` locally.

**Conflict resolution:** when merging `main` into your branch causes conflicts, fix the file manually, stage it, and commit. Never force-push shared branches.

**Good commit messages focus on why, not what:** `fix: prevent heredoc segfault on Ctrl-D` is better than `fix heredoc`.

---

## Skills Assessment

### Strong areas
- Linked list design and manipulation
- State machine for tokenization
- Memory management with the garbage collector
- File I/O: open flags, dup2, pipe mechanics
- Fork/exec pattern
- Pipe plumbing for multi-stage pipelines
- Project structure and separation of concerns

### Areas to reinforce

**File descriptor management for built-ins** — drawing a diagram of which fd is connected to what for every case (single builtin, external command, pipeline with builtin) is the clearest way to internalize this.

**Signal handling** — the signal handler must only set a global flag. All logic runs in the main loop. The three readline functions must be called in the handler for correct prompt redisplay. The difference between interactive mode and execution mode signal behavior is tested.

**`execve` with the environment** — the env list must be converted to a `char**` array and passed as the third argument. Without this, exported variables are invisible to every child process.

**Exit code conventions** — 126 vs 127, 2 for syntax errors, 128+N for signals. These are all tested and each one wrong is a lost point.

**Edge cases in expansion** — a lone `$`, `$` at end of string, `$` before a digit, `$?` immediately followed by text. All need explicit handling in the expander.
