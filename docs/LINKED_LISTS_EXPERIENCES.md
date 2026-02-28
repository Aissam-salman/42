# Embedded Node Linked Lists — The Generic Pattern

## The Problem: Duplicated Code Everywhere

Before this refactor, every linked list type (`t_env`, `t_token`, `t_cmd`) had its own:

- `->next` pointer
- `_last()` function (walk to the end)
- `_add()` function (append to tail)
- `_size()` / `_count()` function (count elements)

That's **12+ near-identical functions** doing the exact same thing — traversing a `->next` pointer — just with different types. Every new struct that needs to be a linked list means writing the same boilerplate again.

```c
// BEFORE: 3 identical "last" functions
t_env   *ft_env_last(t_env *head) {
    while (head->next) head = head->next;
    return head;
}
t_token *ft_token_last(t_token *head) {
    while (head->next) head = head->next;
    return head;
}
t_cmd   *ft_cmd_last(t_cmd *head) {
    while (head->next) head = head->next;
    return head;
}
```

---

## The Solution: Embedded `t_list` Node

Instead of each struct having its own `->next` pointer, we embed a `t_list node` as the **first member** of every struct that needs to be in a linked list:

```c
// The generic node (from libft)
typedef struct s_list {
    void            *content;
    int             index;
    struct s_list   *next;
    struct s_list   *previous;
}   t_list;

// Embed it as FIRST member
typedef struct s_env {
    t_list  node;       // MUST be first — offset 0
    char    *name;
    char    *content;
}   t_env;

typedef struct s_token {
    t_list  node;       // MUST be first — offset 0
    char    *str;
    t_types type;
    char    *path;
}   t_token;

typedef struct s_cmd {
    t_list  node;       // MUST be first — offset 0
    char    *path;
    char    **args;
    int     infd;
    int     outfd;
    int     error_file;
}   t_cmd;
```

---

## Why Offset 0 Matters

When `node` is the first member, the address of the struct **IS** the address of the node:

```
t_env at address 0x1000:
┌──────────────────────────────┐
│ node (t_list)    @ 0x1000    │  ← same address as the t_env itself!
│   ├── content    @ 0x1000    │
│   ├── index      @ 0x1008    │
│   ├── next       @ 0x100C    │
│   └── previous   @ 0x1014    │
├──────────────────────────────┤
│ name (char *)    @ 0x101C    │
│ content (char *) @ 0x1024    │
└──────────────────────────────┘
```

This means casting between `t_env *` and `t_list *` is **safe and well-defined** by the C standard (C99 §6.7.2.1¶13):

> A pointer to a structure object, suitably converted, points to its initial member.

```c
t_env *env = get_some_env();
t_list *node = (t_list *)env;   // OK: points to env->node
t_env *back = (t_env *)node;    // OK: same address
```

---

## What Changed — The Refactoring

### Deleted functions (replaced by generic `ft_lst*`)

| Deleted Function     | Replaced By                          |
|---------------------|--------------------------------------|
| `ft_env_last()`     | `ft_lstlast((t_list *)head)`         |
| `ft_token_last()`   | `ft_lstlast((t_list *)head)`         |
| `ft_cmd_last()`     | `ft_lstlast((t_list *)head)`         |
| `ft_cmd_size()`     | `ft_lstsize((t_list *)head)`         |
| `ft_tokens_count()` | `ft_lstsize((t_list *)head)`         |

### Simplified functions (using `ft_lstadd_back`)

**Before:**
```c
int ft_env_add(t_minishell *minishell, t_env *new_env)
{
    t_env *last;

    if (!minishell || !new_env)
        return (GENERAL_ERROR);
    if (!minishell->head_env)
    {
        minishell->head_env = new_env;
        return (SUCCESS);
    }
    last = ft_env_last(minishell->head_env);
    last->next = new_env;
    return (SUCCESS);
}
```

**After:**
```c
int ft_env_add(t_minishell *minishell, t_env *new_env)
{
    if (!minishell || !new_env)
        return (GENERAL_ERROR);
    ft_lstadd_back((t_list **)&minishell->head_env, (t_list *)new_env);
    return (SUCCESS);
}
```

Same pattern applied to `ft_token_add()` and `ft_cmd_add()`.

### Traversal syntax change

Anywhere you manually walk the list, `->next` becomes `->node.next`:

```c
// BEFORE
while (head) {
    do_something(head);
    head = head->next;
}

// AFTER
while (head) {
    do_something(head);
    head = (t_env *)head->node.next;
}
```

---

## How to Use the Generic Functions

### Adding an element to any list

```c
// For t_env
ft_lstadd_back((t_list **)&minishell->head_env, (t_list *)new_env);

// For t_token
ft_lstadd_back((t_list **)&minishell->head_token, (t_list *)new_token);

// For t_cmd
ft_lstadd_back((t_list **)&minishell->head_cmd, (t_list *)new_cmd);
```

### Getting the size of any list

```c
int env_count   = ft_lstsize((t_list *)minishell->head_env);
int token_count = ft_lstsize((t_list *)minishell->head_token);
int cmd_count   = ft_lstsize((t_list *)minishell->head_cmd);
```

### Getting the last element

```c
t_env   *last_env   = (t_env *)ft_lstlast((t_list *)minishell->head_env);
t_token *last_token = (t_token *)ft_lstlast((t_list *)minishell->head_token);
t_cmd   *last_cmd   = (t_cmd *)ft_lstlast((t_list *)minishell->head_cmd);
```

### Adding to the front

```c
ft_lstadd_front((t_list **)&minishell->head_env, (t_list *)new_env);
```

### Iterating with typed access

When you need to access type-specific fields during traversal:
```c
t_env *current = minishell->head_env;
while (current)
{
    printf("%s=%s\n", current->name, current->content);
    current = (t_env *)current->node.next;
}
```

### Using `previous` pointer (doubly-linked traversal)

Because `t_list` has a `previous` pointer, you get backward traversal for free:
```c
t_env *last = (t_env *)ft_lstlast((t_list *)minishell->head_env);
while (last)
{
    printf("reverse: %s\n", last->name);
    last = (t_env *)last->node.previous;
}
```

### Using the `index` field

```c
ft_lstindex((t_list **)&minishell->head_token);
// Now every token has token->node.index set (0, 1, 2, ...)

t_token *third = (t_token *)ft_lstat_index(
    (t_list *)minishell->head_token, 2);
```

---

## Why This Is Really Useful

### 1. Write Once, Use Everywhere
You never write another `_last()`, `_add()`, `_size()`, `_delone()` again. The `ft_lst*` family handles it for **any** struct with an embedded node.

### 2. New Linked List Types Are Free
Want to add a `t_alias` linked list? Just:
```c
typedef struct s_alias {
    t_list  node;       // that's it — you get the full API
    char    *name;
    char    *expansion;
}   t_alias;
```
Zero new utility functions needed.

### 3. Less Code = Less Bugs
The old codebase had 3 `_last()` functions, 3 `_add()` functions, 3 `_size()` functions — each a potential bug source. Now there's **one** implementation per operation.

### 4. Generic Algorithms Become Possible
Any algorithm that works on `t_list *` works on all your types. Sorting, filtering, mapping — write it once.

### 5. Doubly-Linked for Free
The old structs only had `->next`. Now every struct gets `->previous`, `->index`, and `->content` from `t_list` — useful for debugging, reverse traversal, and generic operations.

---

## Concrete Examples

### Example 1: Counting envs without a dedicated function

```c
// OLD: needed a dedicated function
int count_envs(t_env *head) {
    int i = 0;
    while (head) { i++; head = head->next; }
    return i;
}
int n = count_envs(minishell->head_env);

// NEW: one-liner using the generic function
int n = ft_lstsize((t_list *)minishell->head_env);
```

### Example 2: Adding a new env variable

```c
// OLD: 15 lines of boilerplate
int ft_env_add(t_minishell *ms, t_env *new_env) {
    t_env *last;
    if (!ms || !new_env) return (GENERAL_ERROR);
    if (!ms->head_env) { ms->head_env = new_env; return (SUCCESS); }
    last = ft_env_last(ms->head_env);
    last->next = new_env;
    return (SUCCESS);
}

// NEW: 5 lines
int ft_env_add(t_minishell *ms, t_env *new_env) {
    if (!ms || !new_env) return (GENERAL_ERROR);
    ft_lstadd_back((t_list **)&ms->head_env, (t_list *)new_env);
    return (SUCCESS);
}
```

### Example 3: Finding the last command

```c
// OLD: dedicated function
t_cmd *ft_cmd_last(t_cmd *head) {
    if (!head) return NULL;
    while (head->next) head = head->next;
    return head;
}
t_cmd *last = ft_cmd_last(minishell->head_cmd);

// NEW: generic
t_cmd *last = (t_cmd *)ft_lstlast((t_list *)minishell->head_cmd);
```

### Example 4: Deleting an env variable (unset)

```c
void ft_env_delone(t_env **head_env, char *target_name)
{
    t_env *head = *head_env;
    t_env *prev = NULL;

    while (head)
    {
        if (ft_strcmp(head->name, target_name) == 0)
        {
            if (!prev)
                *head_env = (t_env *)head->node.next;
            else
                prev->node.next = head->node.next;
            head->node.next = NULL;
            return ;
        }
        prev = head;
        head = (t_env *)head->node.next;
    }
}
```

### Example 5: Adding a brand new linked list type

Say you want to add aliases to your shell:

```c
// 1. Define the struct (that's ALL you need)
typedef struct s_alias {
    t_list  node;
    char    *name;
    char    *expansion;
}   t_alias;

// 2. Use it immediately — no new utility functions
t_alias *alias = ft_calloc_gc(1, sizeof(t_alias), &ms->gc);
alias->name = "ll";
alias->expansion = "ls -la";
ft_lstadd_back((t_list **)&ms->head_alias, (t_list *)alias);

// Count them
int n = ft_lstsize((t_list *)ms->head_alias);

// Find last
t_alias *last = (t_alias *)ft_lstlast((t_list *)ms->head_alias);

// Iterate
t_alias *cur = ms->head_alias;
while (cur) {
    printf("alias %s='%s'\n", cur->name, cur->expansion);
    cur = (t_alias *)cur->node.next;
}
```

### Example 6: Reverse-printing tokens (using `previous`)

```c
t_token *last = (t_token *)ft_lstlast((t_list *)minishell->head_token);
printf("Tokens in reverse:\n");
while (last)
{
    printf("  [%s]\n", last->str);
    last = (t_token *)last->node.previous;
}
```

### Example 7: Accessing a token by index

```c
// Index the list first (assigns 0, 1, 2... to each node.index)
ft_lstindex((t_list **)&minishell->head_token);

// Now grab the 3rd token directly
t_token *tok = (t_token *)ft_lstat_index(
    (t_list *)minishell->head_token, 2);
if (tok)
    printf("Token #2: %s (type: %d)\n", tok->str, tok->type);
```

### Example 8: Building an env array for `execve`

```c
char **env_to_array(t_env *head, t_list **gc)
{
    int     size = ft_lstsize((t_list *)head);
    char    **arr = ft_calloc_gc(size + 1, sizeof(char *), gc);
    int     i = 0;

    while (head)
    {
        arr[i++] = ft_strjoin_gc(
            ft_strjoin_gc(head->name, "=", gc),
            head->content, gc);
        head = (t_env *)head->node.next;
    }
    return (arr);
}
```

---

## Summary

| Aspect               | Before (separate `->next`) | After (embedded `t_list node`) |
|----------------------|---------------------------|-------------------------------|
| Lines of list code   | ~60 (duplicated ×3)       | ~15 (shared)                  |
| Functions per type   | 3-4 (last, add, size...)  | 0 (use `ft_lst*`)            |
| Adding a new type    | Write 3-4 new functions   | Just add `t_list node;`      |
| Backward traversal   | Not available              | Free via `node.previous`     |
| Indexing             | Not available              | Free via `ft_lstindex`       |
| Type safety          | Implicit (same type)      | Explicit casts required      |

The only trade-off is the explicit `(t_type *)x->node.next` cast when manually traversing, which is a small syntactic overhead for a large reduction in code duplication.
