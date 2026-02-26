# FINAL REPORT — Minishell Mandatory Audit

---

## 1. Syntax / Organization / Naming

| # | File(s) | Issue |
|---|---------|-------|
| S1 | `main.c:19-26` | `STDOUT_FILENO` and `STDIN_FILENO` are **macros** (always 1 and 0). The checks `STDOUT_FILENO != 1` and `STDIN_FILENO != 0` are **always false** — this code is dead and fd restoration never happens. You probably meant to save/restore the actual fds with `dup` at the start of the loop. |
| S2 | `is_built_in.c:44` | `ft_export(minishell, 2, cmd->args)` passes fd `2` (stderr) as the output fd. `export` with no args should print to **stdout** (fd 1). |
| S3 | `output.c` | `ft_env_print_export_no_param` does not wrap the value in double quotes. Bash prints `declare -x VAR="value"`. This may cost evaluation points. |
| S4 | `errors.h` | `PERMISSION_DENIED = 126` and `IS_DIRECTORY = 126` share the same value. The `IS_DIRECTORY` enum name is never distinguishable from `PERMISSION_DENIED` in code — this is misleading. |
| S5 | `utils.h` | Declares `ft_token_affect` and token-related functions, while the functions live in `src/parsing/` or `src/utils/`. The header split doesn't match the actual directory layout. Not a bug, but evaluation-confusing. |
| S6 | `unset.c` | `ft_unset` loop starts at `i = 0` and compares `args[0]` (command name `"unset"`) against env. It should start at `i = 1`. |
| S7 | `cmds.c:86` | `ft_cmd_add(minishell, NULL)` at the end of `ft_cmd_lst_create` — adding a NULL cmd to the list does nothing (guarded inside `ft_cmd_add`), but it's unnecessary code. |
| S8 | `export.c` | `ft_export` returns early on the first invalid identifier (`return` inside the while-loop). Bash processes **all** arguments, printing errors for each bad one but continuing. |

### How to fix

**S1** — In `ft_minishell_reset`, the intent is to restore stdin/stdout if they were redirected. `STDOUT_FILENO` is a macro that always equals 1, so the check is useless. Instead, at the **top of the main loop** (before any command runs), save the original fds with `dup(STDOUT_FILENO)` and `dup(STDIN_FILENO)` into two local variables (e.g. `saved_out` and `saved_in`). Then in `ft_minishell_reset`, use those saved values to call `dup2(saved_out, STDOUT_FILENO)` and `dup2(saved_in, STDIN_FILENO)` unconditionally, then close the saved copies. Alternatively, you can store `saved_stdin` / `saved_stdout` inside `t_minishell` so the reset function has access to them.

**S2** — In `run_built_in`, change the second argument from `2` to `1` when calling `ft_export`. That's a one-character fix (`2` → `1`). If `cmd->outfd` has been redirected, you should actually pass `cmd->outfd` instead of a hardcoded fd, so `export` respects redirections like `export > file`.

**S3** — In `ft_env_print_export_no_param`, prefix each line with `declare -x `, and wrap the value part in double quotes. When `content` is not NULL, print `declare -x NAME="VALUE"\n`. When `content` is NULL, print `declare -x NAME\n` (no `=`, no quotes). This also fixes F3/F4 at the same time.

**S4** — Give `IS_DIRECTORY` its own distinct value (e.g. a unique internal enum value like `ERR_IS_DIR = 200`), or simply remove the enum entry and use the integer `126` directly when you need it, since both cases map to exit code 126. The enum exists only for readability.

**S5** — Move the prototypes for functions that live in `src/utils/token_affect.c` and `src/parsing/tokens.c` into the header that matches their location (e.g. token-related functions → `parsing.h`, token_affect → `utils.h`). Or consolidate. This is cosmetic only.

**S6** — In `ft_unset`, change the initial value of `i` from `0` to `1`. The loop currently passes `args[0]` (the string `"unset"`) to `ft_env_delone`, which would delete an env variable literally named `unset` if it existed.

**S7** — Remove the `ft_cmd_add(minishell, NULL)` call at the end of `ft_cmd_lst_create`. The guard inside `ft_cmd_add` makes it a no-op, but it's confusing dead code.

**S8** — In the `ft_export` while-loop, replace `return` with a local error-tracking variable (e.g. `ret = GENERAL_ERROR`), call `ft_error` but **don't return**, and `continue` to the next argument. After the loop ends, return the tracked error code. This way all args are processed and errors are printed for each invalid one, matching bash behavior.

---

## 2. Functionalities Not Handled

| # | Feature | Detail |
|---|---------|--------|
| F1 | **`execv` instead of `execve`** | `child_exec.c:67` uses `execv(cmd->path, cmd->args)`. The subject requires `execve`. Without passing the environment array, child processes **do not inherit** exported variables. You need a `ft_env_to_array()` converter and call `execve(cmd->path, cmd->args, envp)`. |
| F2 | **`$?` not updated on signal during heredoc** | After Ctrl-C in heredoc, `exit_status` is set to 130, but the main loop still calls `ft_run_shell` again — `g_signal_glob` is only reset in `setup_signal()` at the start of the next iteration, so timing is fine, but the exit status of the interrupted heredoc **is not propagated** as `$?` because `cached_status` already saved the old value. |
| F3 | **`export` without value** | `export FOO` (no `=`) should add `FOO` to the export list without a value. Currently `ft_fill_env` sets `content = NULL`, but `ft_env_print_export_no_param` always prints `=` after the name even when there is no value. Bash prints `declare -x FOO` (no `=`). |
| F4 | **`export` does not quote values** | `export` with no args should print `declare -x VAR="value"` with double-quoted values. Currently it prints unquoted. |
| F5 | **`env` with args** | Bash `env` prints the environment (ignoring args). Your `ft_env` sets exit_status to 1 when `args[1]` exists. That's acceptable behavior, but evaluators may test `env` with trailing args. |
| F6 | **Empty command after expansion** | If all tokens in a command expand to nothing (e.g. `"$UNDEFINED"`), the args can be all empty strings. `ft_cmd_fill` checks `cmd->args[0][0]`, which is a workaround, but the cmd is still allocated and can produce unexpected behavior. |
| F7 | **Multiple heredocs per command** | Only the **last** heredoc's content is piped to stdin (correct), but all heredocs must still be **read** even if discarded. If the user sends Ctrl-C during a non-last heredoc, that signal may not be handled consistently. |
| F8 | **`cd` with `-` and no OLDPWD** | `ft_cd_back` only checks `ft_env_find(…, "OLDPWD")` and returns `GENERAL_ERROR` silently, without printing an error message. |
| F9 | **Tilde expansion** | `~user` syntax is not handled (only `~/…`). This is optional but can be tested. |
| F10 | **`exit` overflow** | `ft_atoi_safe` uses `long long` multiplication but never checks for overflow. `exit 9999999999999999999` should print "numeric argument required" and exit 2, but instead it silently wraps. |

### How to fix

**F1** — Create a new function (e.g. `ft_env_to_array`) that iterates through `minishell->head_env`, counts the nodes, allocates a `char **` array (with GC), and for each node joins `name`, `"="`, and `content` into a single string. Then in `close_pipe_and_exec`, call this function to build the `envp` array and replace the `execv(cmd->path, cmd->args)` call with `execve(cmd->path, cmd->args, envp)`. This is **mandatory** per the subject and also needed so that `export FOO=bar` is visible to child processes.

**F2** — After the heredoc loop exits (in `ft_heredoc_end` or back in `ft_heredoc_handle`), check if `g_signal_glob == SIGINT`. If so, set `minishell->exit_status = 130` **and** make `ft_run_shell` return early (e.g. `GENERAL_ERROR`) so that the main loop goes to `continue` and the next iteration's `cached_status` reflects 130. The simplest approach: after `ft_heredoc_handle` returns in `ft_dchevron_treat`, check `g_signal_glob` and return an error code to propagate upward.

**F3 / F4** — Both are fixed together in the `ft_env_print_export_no_param` function. See the fix for S3 above: check if `content` is NULL. If NULL → print `declare -x NAME\n`. If not NULL → print `declare -x NAME="VALUE"\n`. The key difference is the conditional `=` and the double quotes around the value.

**F5** — This is low priority. If you want to match bash exactly, just remove the `if (args[1])` check in `ft_env` and always call `ft_env_print`. Bash's `env` builtin ignores extra arguments and prints the environment regardless.

**F6** — After quote/variable expansion in `ft_quotes_handle`, if `token->str` becomes an empty string `""` and the token type is `CMD` or `WORD`, mark it as `GARBAGE`. Then in `ft_cmd_fill`, skip `GARBAGE` tokens when building the args array. This prevents empty commands from being added to the pipeline.

**F7** — In `ft_heredoc_handle`, loop through **all** `IN_DCHEVRON` tokens (not just the last one) and call `ft_heredoc` for each with `mod = 0` (discard), except call `ft_heredoc` with `mod = 1` for the last one. After each heredoc read, check `g_signal_glob == SIGINT` — if set, stop processing further heredocs and return immediately.

**F8** — In `ft_cd_back`, when `ft_env_find(…, "OLDPWD")` returns NULL, call `ft_error(minishell, GENERAL_ERROR, "cd: ", "OLDPWD not set")` before returning. This prints the standard bash error message.

**F9** — `~user` expansion is not required by the mandatory subject. Skip unless you're going for bonus points.

**F10** — In `ft_atoi_safe`, before each `nbr = nbr * 10 + digit` operation, check if the multiplication would overflow `long long`. Compare `nbr` against `LLONG_MAX / 10` before multiplying. If overflow is detected, return `GENERAL_ERROR` immediately so the caller prints "numeric argument required" and exits with code 2. You can also compare the final result against `LONG_MIN` / `LONG_MAX` after applying the sign.

---

## 3. Errors That Might Make the Code Crash

| # | File:Line | Issue |
|---|-----------|-------|
| C1 | `heredoc.c:33` | `ft_strncmp(line, token->str, …)` — if `line` is NULL (Ctrl-D), the `!line` check on the line before should break, but `ft_signal_here_ctrld` returns `SUCCESS` (0). `SUCCESS == 0` so `!line && ft_signal_here_ctrld(…)` evaluates to `!NULL && 0` → false. **The loop does NOT break**, and the next `ft_strncmp` receives `line = NULL` → **segfault**. This is the crash reported by funcheck. |
| C2 | `heredoc_utils.c:21` | `ft_signal_heredoc_handler` calls `close(STDIN_FILENO)`. If the signal fires between `readline` calls, `STDIN_FILENO` is closed and subsequent `readline` or `dup2` calls may fail or crash. |
| C3 | `parser_utils.c` *(ft_quotes_handle)* | `ft_strdup_gc` failure sets `token->str = NULL`, but the caller (`checker_token`) then accesses `token->str[0]` → **segfault** on malloc failure. |
| C4 | `cd.c` *(ft_cd_back)* | `old_pwd = save_pwd()` can return NULL if `getcwd` fails. Then `free(old_pwd)` is fine (free(NULL)), but `update_old_pwd` calls `ft_strdup_gc(old_pwd, …)` with NULL → potential crash depending on your `ft_strdup_gc` implementation. |
| C5 | `cd.c` *(ft_cd, normal path)* | If `ft_try_cd` fails, `old_pwd` (from `save_pwd` → `getcwd(NULL, 0)`) is **never freed** — it's a real `malloc` from libc, not GC-managed. Memory leak on every failed `cd`. |
| C6 | `wait.c` *(ft_wait_subprocess)* | Iterates `cmd = cmd->next` in sync with `pids[i]`. If a pipeline has commands that were not added (e.g. empty commands filtered by `ft_cmd_fill`), `cmd` becomes NULL before `i < size_cmd` → **NULL dereference** in `handler_status`. |
| C7 | `env_setup.c:82` | `getcwd(NULL, 0)` can return NULL (e.g. if started with `env -i`). This NULL is passed to `ft_strjoin_free("PWD=", NULL, SECOND)` which likely dereferences NULL → **crash on startup** when no env is passed. |
| C8 | `token_affect.c` *(ft_dchevron_treat)* | `token->next->str` is checked, but if `token->next` is a GARBAGE token with `str = ""`, the heredoc reads with an empty delimiter — `ft_strncmp("", ...)` matches any empty line including the first empty readline → immediate break. Not a crash but wrong behavior. |

### How to fix

**C1** — The root cause is that `ft_signal_here_ctrld` returns `SUCCESS` which is `0`, making the `&&` short-circuit to false. Two possible fixes:
- **Option A (simplest):** Change `ft_signal_here_ctrld` to return `1` instead of `SUCCESS`. The function's job is to say "yes, we handled Ctrl-D, break now", so returning a truthy value makes sense.
- **Option B:** Restructure the heredoc loop: check `if (!line)` as a standalone condition with `{ ft_signal_here_ctrld(…); break; }` instead of combining it in a single boolean expression. This is clearer and avoids the truthiness confusion.

**C2** — Instead of closing `STDIN_FILENO` in the signal handler (which is not async-signal-safe and leaves stdin broken), only set `g_signal_glob = SIGINT` and write `"\n"` in the handler. Then check `g_signal_glob` **inside the heredoc loop** right after `readline` returns — if it's `SIGINT`, restore stdin from `saved_stdin` and break. This is both safer and more predictable.

**C3** — In `ft_quotes_handle`, after calling `ft_strdup_gc`, check if `token->str` is NULL. If it is, return an error code (instead of void, make the function return `int`). In `checker_token`, check this return value before accessing `token->str[0]`. Alternatively, keep the function void but set `token->str` to `""` (empty string literal) as a safe fallback instead of NULL.

**C4** — In `ft_cd_back`, after `old_pwd = save_pwd()`, check if `old_pwd` is NULL. If it is, print an error with `ft_error` and return `GENERAL_ERROR` before calling `chdir` or `update_old_pwd`. This avoids passing NULL down the chain.

**C5** — In `ft_cd` (the normal path, not `cd -`), after calling `ft_try_cd`, if `res != SUCCESS`, call `free(old_pwd)` before returning. Currently the `free(old_pwd)` is only on the success path. Move it before the `return (res)` on the failure path as well, or restructure so that `free(old_pwd)` always runs at the end of the function regardless of success/failure (single exit point pattern).

**C6** — The mismatch between `size_cmd` (number of forks) and the actual number of `t_cmd` nodes happens because `ft_cmd_fill` may skip adding a cmd if `cmd->args[0][0]` is empty. Fix: count `size_cmd` **after** building the cmd list (using `ft_cmd_size`), not before. In `ft_exec`, move the `size_cmd` computation after `ft_cmd_lst_create` returns, so it reflects the actual number of cmds in the list. Then the wait loop always has exactly as many pids as cmds.

**C7** — In `ft_env_setup`, before calling `ft_strjoin_free("PWD=", getcwd(NULL, 0), SECOND)`, store the `getcwd` result in a temporary variable and check it for NULL. If NULL, use a fallback like `"/"` or simply skip adding `PWD` to the environment. This prevents dereferencing NULL.

**C8** — In `ft_dchevron_treat`, after validating that `token->next` exists and `token->next->str` is not NULL, also check that `token->next->str[0] != '\0'`. If the delimiter is empty, print an error or treat it the same as a syntax error. This is an edge case but prevents the heredoc from matching immediately.

---

## 4. Where Some Allocation Isn't Protected

| # | File:Line | Issue |
|---|-----------|-------|
| A1 | `lexer_utils.c:21,35,49` | `ft_token_create(minishell, buffer)` can return NULL (malloc failure). This NULL is passed to `ft_token_add` which checks `!to_add` and returns `GENERAL_ERROR`, but then `ft_error` is called *again* inside the caller — double error printing. More importantly, if `ft_token_create` returns NULL, the buffer has **not been cleared** (the clear happens inside `ft_token_create` only on success), so the next iteration re-processes stale buffer content. |
| A2 | `parser.c:42` *(handle_word)* | `ft_cmd_find_path` is called without checking its return value. If internal mallocs fail (e.g. `ft_strjoin_gc` in `ft_test_path`), the error is silently ignored and `token->path` stays NULL. |
| A3 | `cd_utils.c:41` *(update_old_pwd)* | `ft_env_new(minishell, "OLDPWD")` return is checked for NULL, but `ft_env_add` return is **not checked**. If add fails, the new env node is leaked (GC-managed, so it's freed eventually, but logically lost). |
| A4 | `export.c` *(ft_create_or_update_env)* | When `old` is found and only `old->content = new->content` is done, `new` itself (the t_env node) is abandoned. GC frees it, but it remains in the GC list indefinitely — minor memory waste on repeated `export VAR=…`. |
| A5 | `env_setup.c:82` | `getcwd(NULL, 0)` return not checked before being passed to `ft_strjoin_free`. See C7 above. |
| A6 | `heredoc.c:20` *(ft_heredoc)* | `dup(STDIN_FILENO)` return value (`saved_stdin`) is never checked. If `dup` fails (returns -1), all subsequent `dup2(saved_stdin, …)` calls will fail silently and STDIN may remain broken for the rest of the session. |
| A7 | `cmds.c:62` *(ft_cmd_fill)* | `ft_token_affect` can return `GENERAL_ERROR`, but `ft_cmd_fill` then returns without closing any open fds in `cmd->infd` / `cmd->outfd` — potential **fd leak** on error paths. |
| A8 | `parser_utils.c` *(ft_quotes_handle)* | `ft_strdup_gc` failure: `token->str` is set to NULL, but the function just calls `ft_error` and returns normally. The calling code (`checker_token`) does **not** check for this failure and proceeds to dereference `token->str`. |

### How to fix

**A1** — Split the `ft_token_add(minishell, ft_token_create(minishell, buffer))` pattern into two steps: first call `ft_token_create` and store the result, then check for NULL (and clear the buffer + return error if NULL), then call `ft_token_add`. This avoids double error printing and ensures the buffer is always cleared. Also move the `ft_bzero(buffer, ...)` out of `ft_token_create` and do it in the caller right after a successful add — this way the buffer is always in a known state regardless of what happened inside `ft_token_create`.

**A2** — In `handle_word`, capture the return value of `ft_cmd_find_path`. If it returns `GENERAL_ERROR`, the command simply has no path (it's not in PATH). This is actually fine for builtins and for later error reporting, but if the failure was due to a malloc error, you should propagate it upward. Consider having `ft_cmd_find_path` return a dedicated error code for malloc failures (distinct from "not found") so the caller can differentiate.

**A3** — After `ft_env_add(minishell, env_old_pwd)`, check the return value. If it fails, print an error with `ft_error`. In practice this is very unlikely to happen, but it's good practice and evaluators may spot it.

**A4** — When the env variable already exists, instead of creating an entirely new `t_env` node, just update `old->content` directly by calling `ft_fill_env` or by doing `old->content = ft_strdup_gc(new_content, ...)`. You can extract the content from the raw string before creating the full node. This avoids allocating a `t_env` that's immediately abandoned.

**A5** — See fix for C7. Store the `getcwd` result, NULL-check it, use a fallback if needed.

**A6** — After `saved_stdin = dup(STDIN_FILENO)`, check if `saved_stdin == -1`. If so, print an error with `perror` or `ft_error` and return early from `ft_heredoc` (also close the pipe fds you just opened). This prevents all downstream `dup2` calls from operating on an invalid fd.

**A7** — In `ft_cmd_fill`, before returning `GENERAL_ERROR`, add cleanup: if `cmd->infd` is not `STDIN_FILENO`, close it. If `cmd->outfd` is not `STDOUT_FILENO`, close it. This ensures no fds are leaked when a token parsing error occurs mid-command. You could also create a small helper `ft_cmd_close_fds(t_cmd *cmd)` to reuse this logic.

**A8** — See fix for C3. Either make `ft_quotes_handle` return an int error code and check it in `checker_token`, or set `token->str` to a safe fallback like an empty string literal `""` so that `token->str[0]` doesn't segfault. The first approach is cleaner.

---

## Priority Summary

| Priority | Items |
|----------|-------|
| **CRITICAL (will crash / fail eval)** | C1 (heredoc segfault), F1 (execv → execve), S2 (export fd), S6 (unset i=0) |
| **HIGH (wrong behavior visible to tester)** | C5 (cd leak), C6 (wait NULL deref), C7 (startup crash no env), F3/F4 (export format), F10 (exit overflow) |
| **MEDIUM (edge-case crashes)** | C2, C3, C4, C8, A1, A6, A7, A8 |
| **LOW (cosmetic / organization)** | S1, S3, S4, S5, S7, S8, A2, A3, A4 |
