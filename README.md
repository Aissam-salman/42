# 42

My projects from [42 Paris](https://42.fr/en/homepage/): C, C++, systems programming, networking and infrastructure.

```
common-core/   the core curriculum
post-common/   specialisation projects
tools/         scripts and editor/shell config used at school
```

## Highlights

| Project | What it is | Topics |
| --- | --- | --- |
| [webserv](common-core/webserv) | HTTP server in C++98 with nginx-like configuration and CGI | sockets, `poll`, HTTP, CGI |
| [minishell](common-core/minishell) | A small bash: parsing, pipes, redirections, built-ins, signals | `fork`/`exec`, file descriptors, parsing |
| [cub3d](common-core/cub3d) | Wolfenstein 3D style engine rendered by raycasting | raycasting, maths, MiniLibX |
| [inception](common-core/inception) | nginx, MariaDB and WordPress, each in its own hand-written image | Docker, Compose, networking |
| [ft_transcendence](common-core/ft_transcendence) | "Aura", a real-time 1v1 card game in the browser | TypeScript, WebSockets, PostgreSQL, Docker |

## Common core

| Project | What it is |
| --- | --- |
| [libft](common-core/libft) | C standard library functions rewritten, plus lists and utilities |
| [ft_printf](common-core/ft_printf) | `printf` reimplementation |
| [get_next_line](common-core/get_next_line) | Read a file descriptor line by line |
| [push_swap](common-core/push_swap) | Sort a stack with a limited instruction set (Turk algorithm) |
| [pipex](common-core/pipex) | Shell pipelines in C |
| [minitalk](common-core/minitalk) | Client/server messaging over UNIX signals |
| [fract-ol](common-core/fract-ol) | Mandelbrot and Julia set explorer |
| [philo](common-core/philo) | Dining philosophers with threads and mutexes |
| [netpractice](common-core/netpractice) | IP addressing and routing exercises |
| [cpp](common-core/cpp) | C++98 modules 00 to 09 |

## Post common core

| Project | What it is |
| --- | --- |
| [ft_ls](post-common/ft_ls) | `ls` reimplementation (in progress) |
| [ft_linux](post-common/ft_linux) | A Linux system built from source |
| little-penguin | Linux kernel development (in progress) |
| [iot](post-common/iot) | Inception of Things (planned, group project) |

## Team projects

`minishell` and `cub3d` were built with [FardeauRobot](https://github.com/FardeauRobot). `webserv` was built with FardeauRobot and tgomez-f.
`ft_transcendence` was built by a team of four (althorel, tibras, lclement, alamjada). Imported projects keep their original commit history and authors.

## Build

Each project is self-contained: run `make` in its directory (see the project README for `inception` and `ft_transcendence`). `fract-ol` and `cub3d` need X11 (Linux).
