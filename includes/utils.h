/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   utils.h                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/19 13:20:04 by alamjada          #+#    #+#             */
/*   Updated: 2026/02/23 12:56:29 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef UTILS_H
# define UTILS_H

# include "struct.h"

// ── UTILS ───────────────────────────────────────────

// UTILS/TOKENS.C
int		ft_tokens_count(t_token *head);
t_token	*ft_token_create(t_minishell *minishell, char *buffer);
int		ft_token_add(t_minishell *minishell, t_token *to_add);
int		ft_find_token(t_types type, t_token *head);
//------

// UTILS/CMDS_UTILS.C
int		ft_cmd_add(t_minishell *minishell, t_cmd *to_add);
int		ft_cmd_size(t_cmd *cmd_head);
t_cmd	*ft_cmd_new(t_minishell *minishell);

// UTILS/CMDS.C
int		ft_token_affect(t_minishell *minishell, t_cmd *cmd, t_token **token,
			int *i);
int		ft_token_word_count(t_token *current);
int		ft_cmd_lst_create(t_minishell *minishell);
//------

// UTILS/ENV_SETUP.C
t_env	*ft_env_new(t_minishell *minishell, char *str);
int		ft_env_add(t_minishell *minishell, t_env *new_env);
t_env	*ft_env_find(t_env *head_env, char *to_find);
int		ft_env_setup(t_minishell *minishell, char **envp);
//------


// UTILS/ENV_SETUP_UTILS.C
int	ft_fill_env(t_minishell *minishell, t_env *new, char *str);
//------

// UTILS/HEREDOC.C
void	ft_heredoc_handle(t_minishell *minishell, t_cmd *cmd, t_token *token);
void	ft_heredoc(t_minishell *minishell, t_cmd *cmd, t_token *token, int mod);
//------

// UTILS/HEREDOC_UTILS.C
void	ft_signal_heredoc_handler(int sig);
int		ft_signal_here_ctrld(int saved_stdin, t_token *token);
int		ft_signal_here_ctrlc(int saved_stdin, char *line);
int		ft_here_pipe(int pipefd[2]);
void	ft_heredoc_end(int pipefd[2], t_minishell *minishell, int mod,
			t_cmd *cmd);
//------

// UTILS/OUTPUT.C
void	ft_env_print(t_env *head, int fd);
void	ft_env_print_export_no_param(t_env *head, int fd);
void	ft_cmd_print(t_cmd *head);
void	ft_tokens_print(t_token *head);
void	ft_type_print(t_token *token);
//------

// UTILS/ERRORS.C
int		ft_error(t_minishell *minishell, int error, char *str1, char *str2);
void	ft_exit(t_minishell *minishell, int error, char *str);
//------

// UTILS/SIGNAL_CORE.C
void	signal_callback_handler(int sig);
void	setup_signal(void);
//------

#endif
