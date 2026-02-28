# Lexer

The lexer is the first step: it takes the raw string the user typed and cuts it into a list of tokens — small labeled pieces.

---

## What it does

It reads the input character by character and groups characters into tokens. Each token has a string (its content) and a type (what it represents: a word, a pipe, a redirection operator, etc.).

A second pass assigns the final types: `|` becomes PIPE, `<` becomes IN_CHEVRON, `<<` becomes IN_DCHEVRON, `>` becomes OUT_CHEVRON, `>>` becomes OUT_DCHEVRON, everything else is WORD at this stage.

---

## State machine

The lexer runs a state machine with four states:

- **Normal** — reading regular characters
- **Inside single quotes** — everything is literal, no special meaning
- **Inside double quotes** — `$VAR` still expands but operators are literal
- **Waiting** — just finished an operator, ready for the next token

The key rule: operators (`|`, `<`, `>`) only split tokens when the state is Normal. Inside any quotes, they are treated as plain characters.

---

## What to be aware of

**Operators glued to words** — `echo hello>outfile` must produce three tokens: `echo`, `hello`, `>`, `outfile`. The tricky part is detecting the boundary between a word character and an operator character mid-buffer and flushing correctly.

**Double operators** — `>>` must be recognized as a single token, not two `>`. The logic reads ahead or uses the buffer length to decide when to flush. `>>>` must produce `>>` then `>`.

**Tabs** — tabs must be treated as whitespace separators, same as spaces. If only space is handled, commands with tab indentation silently break.

**Quote state and operators** — the state must be updated before deciding whether a `|` splits a token. If the state update happens after the operator check, you get a subtle off-by-one where the first character of a new quote is misclassified.

**Token creation failure** — if memory allocation fails during token creation, the internal buffer must still be cleared. If it's not, the next iteration re-processes stale content, producing ghost tokens.

**Unclosed quotes** — the lexer must detect when the input ends while still inside a quote state and reject the line with a syntax error.
