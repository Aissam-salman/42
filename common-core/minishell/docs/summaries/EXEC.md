# Execution

Execution takes the command list built by the parser and actually runs the commands, handling pipes, redirections, heredocs, built-ins, signals, and exit statuses.

---

## Overall flow

1. Build the command list from the token list (open redirection files, record file descriptors per command).
2. If it's a single built-in: apply redirections in the parent process, run the built-in, restore file descriptors.
3. Otherwise: for each command, create a pipe, fork a child. The child sets up its file descriptors (pipe connections + redirections) then executes.
4. Parent closes its copies of the pipe ends after each fork.
5. Wait for all children and collect exit statuses.

---

## Pipes

A pipe is a one-way channel between two processes. The write end of pipe N is stdout for command N, the read end of pipe N is stdin for command N+1.

**The parent must close both ends of every pipe after forking.** If the parent keeps the write end open, the next command will never receive EOF and will hang waiting for more input forever.

**Each child must close the pipe ends it doesn't use.** A child that writes to the pipe must close the read end. A child that reads must close the write end. Leaving them open causes hangs and file descriptor leaks.

For a middle command in a 3+ command pipeline, two things happen: its stdin is connected to the previous pipe's read end, and its stdout is connected to the next pipe's write end. A common mistake is connecting the new pipe to stdin instead of stdout, which completely breaks any pipeline with 3 or more commands.

---

## Redirections

Redirections change where a command reads from or writes to, independent of the pipe connections.

The order matters: redirections are applied after pipe connections. If a command has both a pipe connection and a `>` redirection, the `>` wins for stdout — the command's output goes to the file, not the pipe. This means the next command in the pipeline receives EOF immediately.

**Failed redirections must stop execution.** If a file can't be opened, the command must not run. The exit code must be 1, not 0.

**Multiple redirections, last wins** — `> a > b > c echo hello` creates `a` and `b` as empty files and writes to `c`. All three files are opened and closed, but only the last one ends up connected to stdout.

---

## Heredoc (`<<`)

A heredoc lets the user type multi-line input until a delimiter line. The shell reads this input before any execution starts.

The data is stored in a pipe in kernel memory (not a temp file). The shell writes the user's lines into the write end of the pipe, then closes the write end. When the child later reads from the read end, it gets the content and then EOF.

**The write end must be closed after the loop.** If it stays open, the reading command will never see EOF and will hang indefinitely.

**Multiple heredocs on one command** (`<< A << B`): all of them must be read to consume the terminal input, but only the last one is actually connected to the command's stdin. The rest are read and discarded.

**Ctrl-D during heredoc** — `readline` returns NULL on EOF. This must be checked before doing anything else with the returned line. If NULL is passed to a string comparison function, the result is a segfault.

**Ctrl-C during heredoc** — the heredoc must be cancelled cleanly. The pipe must be closed and the shell must return to the prompt with exit status 130. Without specific handling, Ctrl-C during heredoc can corrupt the terminal state.

---

## Environment and `execve`

Child processes must receive the environment that the shell maintains — including variables set with `export`. Using `execv` instead of `execve` passes no environment, so any `export`ed variable is invisible to child processes. The environment linked list must be converted to a `char **` array and passed to `execve`.

---

## Built-ins

Some commands must run in the parent process because they modify the shell's own state: `cd` (changes the shell's working directory), `export` and `unset` (modify the env list), `exit` (exits the shell). Running these in a child would have no effect on the parent.

Others (`echo`, `pwd`, `env`) can run in either context, but when they appear in a pipeline they must run in a child so their output can feed the next command.

**Built-in with redirection in the parent** — when a single built-in runs in the parent with a `> file` redirection, the shell must manually save the real stdout, connect stdout to the file, run the built-in, then restore stdout. Without this, the built-in writes to the terminal and the file stays empty.

**Built-in exit code propagation** — the return value of each built-in must be stored as the shell's current exit status. Many built-ins return an error code that gets silently ignored.

**Built-in in a pipeline** — when a built-in is in a pipeline, it runs in a child. Changes it makes (like `export`) do not affect the parent shell. This is correct bash behavior.

---

## Signals

Three contexts require different behavior:

**At the prompt** — Ctrl-C should print a new line and redisplay the prompt. `$?` becomes 130. Ctrl-\\ is ignored.

**During command execution** — the parent ignores Ctrl-C and Ctrl-\\. The child uses default signal behavior (gets killed). The parent then reads the child's exit status and sets `$?` to 128 + signal number (130 for Ctrl-C, 131 for Ctrl-\\).

**During heredoc** — Ctrl-C must cancel the heredoc, close the pipe, and return to the prompt with `$?` = 130.

The subject allows exactly one global variable, used to communicate the received signal from the handler to the main loop. The signal handler itself should only set this variable and do the minimum to redisplay the prompt. All logic happens in the main loop after reading the variable.

---

## Exit status conventions

| Situation | `$?` |
|-----------|------|
| Command succeeded | 0 |
| General failure (cd error, etc.) | 1 |
| Syntax error | 2 |
| File is a directory / no execute permission | 126 |
| Command not found | 127 |
| Killed by Ctrl-C | 130 |
| Killed by Ctrl-\\ | 131 |

The last command in a pipeline sets `$?`, not the first.

---

## Critical pitfalls

**Single command never waited** — if the wait call is guarded by `size_cmd > 1`, single external commands like `sleep 3` appear to do nothing. The shell returns immediately while the child runs in the background as a zombie.

**`$EMPTY` expanding to an empty command** — after expansion, if the command name is an empty string, it must be silently skipped. Otherwise the shell will try to execute `""` and print "command not found".

**`unset` loop starting at index 0** — the args array starts with the command name itself (`"unset"`). The loop must start at index 1. Starting at 0 would delete an env variable literally named `unset` if it existed.

**`export` with no args printing to stderr** — `export` with no arguments should print to stdout. Passing file descriptor 2 (stderr) instead of 1 sends the output to the wrong place.

**`dup` failure in heredoc** — saving stdin with `dup` before a heredoc can fail if the process has too many open file descriptors. The return value must be checked. If it's -1, subsequent restore attempts will operate on an invalid descriptor and leave stdin broken for the rest of the session.

**`getcwd` returning NULL** — if the shell starts with no environment (`env -i ./minishell`) or the current directory is deleted, `getcwd` returns NULL. Passing NULL to any string function causes a crash. Always check the return value and fall back to `"/"` or the stored `$PWD`.
