# Parser

The parser takes the token list from the lexer and gives meaning to it: it validates the structure, strips quotes, expands variables, and resolves what command should be executed.

---

## What it does

Three things happen in sequence for each token:

1. **Quote removal and variable expansion** — quotes are stripped, `$VAR` is replaced with its value, `$?` is replaced with the last exit status.
2. **Syntax validation** — catches invalid structures: `| |`, a pipe at the start, a redirection with nothing after it, unclosed operators.
3. **Command resolution** — the first word of each command is looked up in PATH to find its full path.

---

## Variable expansion rules

- Inside **single quotes**: nothing is expanded, everything is literal.
- Inside **double quotes**: `$VAR` is expanded but operators stay literal.
- Outside quotes: both `$VAR` and operators are active.

The expansion reads the variable name by consuming alphanumeric characters after the `$`. It stops at any non-alnum character.

---

## What to be aware of

**Lone `$`** — `echo $` or `echo "$"` must print a literal `$`. If the character after `$` is a space, end of string, a quote, or another `$`, the dollar sign must be kept as-is. Currently the expansion consumes it and produces nothing.

**`$` followed by a digit** — `echo $1` should print nothing (positional parameters are not required). The risk is that the expansion reads `1` as part of the variable name and looks up an env var named `1`, finding nothing but still consuming the digit.

**Empty result after expansion** — if `$UNDEFINED` expands to an empty string and that was the entire command, the command must be silently ignored with exit 0. If it flows to execution, the shell will try to run an empty string and produce a confusing "command not found".

**Quoted filenames in redirections** — `< "file"` means open the file named `file`, not `"file"`. Quote removal must happen on the redirection target token before the file is opened. If it doesn't, the shell tries to open a file whose name literally includes the quote characters.

**Redirection before command** — `> outfile echo hello` is valid. The parser must collect all redirections regardless of their position, then treat the remaining word as the command.

**Redirection with no command** — `> outfile` with nothing else is valid. It creates the file and exits 0. There is no command to run.

**Syntax error exit code** — bash uses exit code 2 for syntax errors (`| ls`, `> |`). This must be set correctly, not 1.

**Heredoc delimiter quoting** — if the delimiter is quoted (`<< "EOF"`), variable expansion inside the heredoc body is disabled. If unquoted (`<< EOF`), `$VAR` inside the body gets expanded. The parser must track whether the delimiter token had quotes before removing them.
