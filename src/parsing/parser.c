/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parser.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: fardeau <fardeau@student.42.fr>            +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/06 18:26:24 by alamjada          #+#    #+#             */
/*   Updated: 2026/02/27 19:42:17 by fardeau          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

int	handle_redirection(t_minishell *minishell, t_token *token)
{
	if (ft_check_redirection(token->str) == 0)
		return (ft_error(minishell, ERR_SYNTAX, ERRS_SYNT_NEAR, token->str));
	if (!token->node.next)
		return (ft_error(minishell, ERR_SYNTAX, ERRS_SYNT_NEAR,
				ERR_TOK_NEWLINE));
	if (is_redirection((t_token *)token->node.next)
		|| ((t_token *)token->node.next)->type == PIPE)
		return (ft_error(minishell, ERR_SYNTAX, ERRS_SYNT_NEAR,
				((t_token *)token->node.next)->str));
	return (SUCCESS);
}

void	handle_word(t_token *token, t_minishell *minishell, int *cmd_find)
{
	if (*cmd_find == 0)
	{
		ft_cmd_find_path(minishell, token);
		token->type = CMD;
		*cmd_find = 1;
	}
	else if (ft_check_flags(token->str) == 1)
		token->type = FLAG;
}

int	handle_pipe(t_minishell *minishell, t_token *token, int *cmd_find)
{
	if (*cmd_find == 0 || !token->node.next
		|| ((t_token *)token->node.next)->type == PIPE)
		return (ft_error(minishell, ERR_SYNTAX, ERRS_SYNT_NEAR, token->str));
	*cmd_find = 0;
	return (SUCCESS);
}

int	checker_token(t_minishell *minishell)
{
	t_token	*token;
	int		cmd_find;

	cmd_find = 0;
	token = minishell->head_token;
	while (token)
	{
		ft_quotes_handle(minishell, token);
		if (!token->str || (!token->str[0] && !cmd_find))
			token->type = GARBAGE;
		if (is_redirection(token))
		{
			if (handle_redirection(minishell, token))
				return (ERR_SYNTAX);
			if (token->node.next)
				token = (t_token *)token->node.next;
		}
		else if (token->type == WORD)
			handle_word(token, minishell, &cmd_find);
		else if (token->type == PIPE)
			if (handle_pipe(minishell, token, &cmd_find))
				return (ERR_SYNTAX);
		token = (t_token *)token->node.next;
	}
	return (SUCCESS);
}
