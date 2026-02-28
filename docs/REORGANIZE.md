# File Reorganization Report

## Motivation

The original file layout suffered from:
- **Meaningless names** (`check.c`, `check2.c`, `cntrl.c`) — impossible to
  know what a file does without reading it.
- **`utils/` as a dumping ground** — 10 files mixing token logic, heredoc
  execution, env operations, error handling, and output.
- **Misplaced responsibilities** — `token_affect.c` (parsing logic) and
  `heredoc.c` (execution logic) lived in `utils/`.
- **Dead or near-empty files** — `export_utils.c` contained only comments,
  `env_setup_utils.c` held a single helper that belonged with its caller.

## Principles Applied

1. **Single responsibility per file** — each file name tells you exactly
   what is inside.
2. **Locality** — functions live in the directory of the subsystem that
   owns them (parsing, core/exec, built_in, utils).
3. **42 norm compliance** — max 5 functions per file, 25 lines per function,
   80 chars per line, 4 parameters per function.
4. **Minimal utils/** — only truly shared helpers remain here; anything
   that belongs to a specific subsystem was moved to that subsystem.

---

## Changes

### Renames (same directory)

| Old name | New name | Rationale |
|---|---|---|
| `parsing/check.c` | `parsing/syntax_check.c` | Validates flags and redirections |
| `parsing/check2.c` | `parsing/path_resolve.c` | Resolves command paths via PATH |
| `parsing/parser_utils.c` | `parsing/expander.c` | Expands quotes and variables |
| `parsing/tokens.c` | `parsing/token.c` | Singular: token list operations |
| `core/cntrl.c` | `core/redir.c` | Handles redirections, not "control" |
| `core/child_exec.c` | `core/child.c` | Child process creation |
| `core/child_exec_utils.c` | `core/child_utils.c` | Child helpers |
| `core/handler.c` | `core/pipe_handler.c` | Specifically handles pipe fd routing |
| `core/signal_shell.c` | `core/signal.c` | Signal setup |
| `built_in/is_built_in.c` | `built_in/builtin.c` | Builtin detection and dispatch |
| `utils/errors.c` | `utils/error.c` | Singular consistency |
| `utils/output.c` | `utils/env_print.c` | Describes what it actually prints |
| `utils/cmds_utils.c` | `utils/cmd_list.c` | Command linked-list operations |

### Moves (changed directory)

| Old path | New path | Rationale |
|---|---|---|
| `utils/token_affect.c` | `parsing/token_dispatch.c` | Assigns tokens to commands — parsing logic |
| `utils/heredoc.c` | `core/heredoc.c` | Heredoc is an execution-time operation |
| `utils/heredoc_utils.c` | `core/heredoc_utils.c` | Companion to heredoc.c |

### Merges

| Source file | Merged into | Detail |
|---|---|---|
| `utils/env_setup_utils.c` | `utils/env_setup.c` | `ft_fill_env` made `static` — only called by `ft_env_new` in the same file (5 funcs total) |
| `built_in/extra_bin.c` | `built_in/builtin.c` | `ft_extra_bin` grouped with `is_built_in` and `run_built_in` which call it (3 funcs total) |

### Deletions

| File | Reason |
|---|---|
| `utils/export_utils.c` | Dead code — contained only comments, no active function |
| `utils/env_setup_utils.c` | Merged into `env_setup.c` |
| `built_in/extra_bin.c` | Merged into `builtin.c` |

---

## Final File Tree

```
src/
├── main.c                        # Entry point, REPL loop
├── display.c                     # ASCII header
│
├── parsing/
│   ├── lexer.c                   # Tokenizer state machine
│   ├── lexer_utils.c             # Lexer helper functions
│   ├── parser.c                  # Token type validation
│   ├── syntax_check.c            # Flag and redirection syntax checks
│   ├── path_resolve.c            # PATH lookup, pipe/redir detection
│   ├── expander.c                # Quote removal, $VAR expansion
│   ├── token.c                   # Token list operations (create/add/find)
│   ├── token_dispatch.c          # Assign tokens to t_cmd nodes
│   └── cmds.c                    # Build command list from token stream
│
├── core/
│   ├── exec.c                    # Pipeline orchestration
│   ├── child.c                   # Fork + execve
│   ├── child_utils.c             # t_child allocation and init
│   ├── pipe_handler.c            # Pipe fd routing (first/mid/last)
│   ├── redir.c                   # Open, dup2, redirection dispatch
│   ├── heredoc.c                 # Heredoc reading and expansion
│   ├── heredoc_utils.c           # Heredoc signals and pipe helpers
│   ├── signal.c                  # Signal handlers
│   └── wait.c                    # waitpid and exit-status handling
│
├── built_in/
│   ├── builtin.c                 # is_built_in + run_built_in + ft_extra_bin
│   ├── cd.c                      # cd implementation
│   ├── cd_utils.c                # PWD/OLDPWD updates
│   ├── echo.c                    # echo with -n
│   ├── env.c                     # env (print all)
│   ├── exit.c                    # exit with numeric arg handling
│   ├── export.c                  # export with validation
│   ├── pwd.c                     # pwd
│   └── unset.c                   # unset
│
└── utils/
    ├── cmd_list.c                # t_cmd linked-list ops
    ├── env_setup.c               # t_env list ops + env init from envp
    ├── env_print.c               # ft_env_print, ft_env_print_export
    ├── error.c                   # ft_error, ft_exit
    └── debug.c                   # Debug print helpers
```

## Header Updates

All four module headers were updated to match:
- **`parsing.h`** — added `token_dispatch` and `cmds` declarations, renamed
  sections.
- **`exec.h`** — added `heredoc`, `heredoc_utils`, `signal` declarations,
  removed duplicate `child_set` prototype, renamed sections.
- **`utils.h`** — removed `heredoc`, `token_affect`, `env_setup_utils`
  declarations that moved to other headers.
- **`built_ins.h`** — grouped `ft_extra_bin` under `builtin.c`, removed
  standalone `extra_bin.c` section.

## Makefile Updates

All `*_FILES` variables rewritten to match the new filenames. Fixed typo
`DEBUF_FILES` → `DEBUG_FILES`.
