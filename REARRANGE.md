# REARRANGE PLAN (functions/files)

Goal: make file ownership consistent (Parsing / Exec / Built-ins / Utils) and remove temporary placements.

## Priority 1 (high confidence)

<!-- ### 1) `src/reformat.c` should disappear (temporary bucket)
`reformat.c` currently contains command-list token assignment logic, not “reformat”.

**Move these functions:**
- `ft_token_affect(...)`
- `ft_dchevron_treat(...)`
- (keep helper static) `ft_simple_redirection(...)`

**Target:**
- `src/utils/cmds.c` (same module as `ft_cmd_lst_create`)
  - OR `src/utils/cmds_affect.c` if you prefer split by file size.

**Why:**
- `ft_cmd_lst_create` directly depends on `ft_token_affect`, so keeping them in one module is cleaner.
- Removes a misleading file name from root `src/`.

**After move:**
- Remove `src/reformat.c` from `SRCS` in `Makefile`.
- Keep prototype `ft_token_affect` in `includes/utils.h` (or move to a dedicated `cmds.h` if you create one). -->

---

<!-- ### 2) Move parser expansion/quotes helpers out of `utils/`
`src/utils/parser_utils.c` is parsing logic (expansion + quotes), not generic utils.

**Move file:**
- `src/utils/parser_utils.c`

**Target directory:**
- `src/parsing/` (recommended new name: `expand_quotes.c` or `parser_expand.c`)

**Functions impacted:**
- `ft_expand_separator`
- `ft_expand_error_val`
- `ft_expand`
- `ft_quotes_utils`
- `ft_quotes_handle`

**Why:**
- Called by parser flow (`checker_token`), and semantically belongs to parsing stage.

**After move:**
- Update `Makefile` path in `SRCS`.
- Keep prototypes in `includes/parsing.h` (already partially aligned). -->

---

<!-- ## Priority 2 (cleanup / consistency)

### 3) Split debug print functions from runtime env printing
`src/utils/output.c` mixes production output and debugging dumps.

**Keep in output/runtime file:**
- `ft_env_print`
- `ft_env_print_export_no_param`

**Move to debug file (new):**
- `ft_cmd_print`
- `ft_tokens_print`
- `ft_type_print`

**Target:**
- `src/utils/debug_print.c`

**Why:**
- Reduces noise in runtime-oriented files.
- Makes it easy to exclude debug code later if needed. -->

---

<!-- ### 4) Optional: move shell signal setup near shell lifecycle
`src/utils/signal_core.c` handles interactive shell signals (`setup_signal`).

**Current functions:**
- `signal_callback_handler`
- `setup_signal`

**Suggested target:**
- `src/exec/signal_shell.c` (or `src/core/signal_shell.c` if you add `core/` later)

**Why:**
- This is shell runtime behavior, not generic utility.
- Heredoc has dedicated signal helpers already, so naming them side-by-side is clearer. -->

---

## Priority 3 (structural, optional)

### 5) Consider renaming `src/built_in/` to `src/builtins/`
Only if your team wants naming consistency and can touch all paths at once.

**Impact:**
- `Makefile` `SRCS`
- Comments/section titles in headers
- Any scripts/docs that reference `built_in/`

---

## Header ownership checklist

When moving files, update ownership of prototypes so each module exposes its API from the right header:

- `includes/parsing.h`
  - keep `ft_quotes_handle` (+ parsing expansion API if public)
- `includes/utils.h`
  - keep env/tokens/cmd list helpers
  - remove parsing-related section comments once parser helpers move
- `includes/exec.h`
  - only execution/redirection/signal-runtime APIs

---

## Minimal migration order (safe)

1. Move `ft_token_affect` (+ redirection helpers) from `reformat.c` into cmd module.
2. Remove `src/reformat.c` from `Makefile`.
3. Move `parser_utils.c` into `src/parsing/` and update `Makefile`.
4. Build + run tester.
5. (Optional) split debug prints and signal file rename.

---

## Notes

- Keep function behavior unchanged during moves; do pure relocation first.
- Do naming cleanup in a second pass (to avoid mixing refactor + behavior changes).
- If you want, I can apply this plan directly in code in small commits/steps.