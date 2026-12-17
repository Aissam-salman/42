# Additionals

Tools, patterns, and concepts that support the project but aren't part of the shell logic itself.

---

## Garbage Collector

The project uses a custom garbage collector instead of manual `malloc`/`free`. Every allocation is tracked in a linked list. A single call at the end frees everything at once.

**How it works:** every GC-aware allocation adds the returned pointer to a list. When you want to release a whole scope of memory, you call free-all, which walks the list and frees each pointer plus the list nodes.

**What to be aware of:**
- Memory returned by external libraries (like `readline`) is not tracked by the GC. It must be freed manually or added to the GC explicitly with the manual-add function.
- The GC frees memory but does not nullify the original pointer. After free-all, all pointers that referenced GC memory are dangling. Don't use them.
- In child processes after `fork`, the GC list is inherited. Call free-all in the child before `_exit` to avoid leaking in the child's address space.
- GC-managed memory and manually managed memory must not be mixed for the same pointer. Freeing a GC-tracked pointer manually, then letting the GC free it again, is a double-free.

---

## Redundancies in the Codebase

Several patterns are duplicated and should be aware of:

**Linked list boilerplate** — the env list, token list, and command list each had their own `_last`, `_add`, and `_size` functions that do the exact same thing. These are unified by embedding the generic list node as the first struct member, allowing one set of generic functions to handle all three types.

**Flag checking** — there are two separate functions for checking whether a token is a flag (`-n` style), living in different files. One is echo-specific, the other is general. The general one is called at parse time to assign token types, the specific one is called again at runtime inside echo. This double-check is redundant.

**Redirection detection** — there's a function that checks if a raw string is a redirection operator, and another that checks if a typed token is a redirection. After the lexer assigns types, the string-based check is redundant — always use the type-based check post-lexer.

**Cleanup code** — the GC free + history clear + exit sequence is written in three different places. It should live in one place and be called from the others.

**`save_pwd` and `pwd`** — two functions both call `getcwd` with the same pattern. One stores the result, the other prints it. They should share the underlying `getcwd` call.

**Heredoc handling** — the heredoc case is handled in two separate places in the codebase. One path is dead code because the other catches it first. The dead path should be removed.

---

## File / Module Organization

The original layout had several problems: files named `check.c`, `check2.c`, `cntrl.c` with no indication of what they do, a `utils/` folder used as a dumping ground for anything, and parsing logic living in `utils/` while execution logic lived in `helpers/`.

The reorganization principle: **each file's name tells you exactly what it does, and files live in the directory of the subsystem that owns them.**

- Parsing logic (token assignment, syntax checks, path resolution, expansion) → `parsing/`
- Execution logic (fork, exec, pipes, redirections, heredoc, signals, wait) → `core/`
- Built-in commands → `built_in/`
- Truly shared helpers only (env list operations, error handling, output) → `utils/`

The 42 norm (max 5 functions per file, 25 lines per function, 4 parameters) drives the file count up, so getting the organization right matters for readability.

---

## Debugging Approach

**Compiler warnings first** — most runtime crashes are visible at compile time if all warnings are enabled. Shadow variables, implicit casts, unreachable code, and missing return values all become errors before the program even runs.

**ASan + UBSan** — compile with `-fsanitize=address,undefined`. This catches out-of-bounds accesses, NULL dereferences, signed overflow, and use-after-free before they manifest as mysterious crashes. Faster than Valgrind for interactive use.

**Valgrind for leaks** — use `--leak-check=full --track-fds=yes`. The `--track-fds` flag shows open file descriptors at exit, revealing fd leaks from unclosed pipe ends.

**GDB backtrace** — when a crash happens, load the binary with the core dump and run `bt`. It shows the exact call chain at the moment of death, with line numbers.

**Wolf fence** — for a bug with no obvious location, divide the code flow in half. Add a sanity print or assertion at the midpoint. If the bug appears before it, the problem is in the first half. Repeat recursively. Finds any bug in log2(N) steps.

**Heisenbugs** — if adding a `printf` makes the crash disappear, the bug is memory-related. The extra allocation changes the heap layout and shifts the corruption target. Use ASan instead, which instruments without altering layout significantly.

**`strace`** — if the program hangs, `strace` shows the last system call. If it's `read(0, ...)`, the process is waiting for stdin — likely a pipe whose write end was never closed.
