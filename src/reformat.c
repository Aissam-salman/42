/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   reformat.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/23 12:47:06 by tibras            #+#    #+#             */
/*   Updated: 2026/02/24 09:17:54 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

int	ft_dchevron_treat(t_minishell *minishell, t_token *token, t_cmd *cmd,
		t_token **token_ptr)
{
	if (!token->next || !token->next->str)
		return (ft_error(minishell, ERR_SYNTAX, ERR_SYNT_NEWLINE, NULL));
	else
	{
		if (token->next)
			token->next->type = WORD;
		ft_heredoc_handle(minishell, cmd, token);
		*token_ptr = token->next;
	}
	return (SUCCESS);
}

static int	ft_simple_redirection(t_minishell *minishell, t_token **token_ptr,
		t_cmd *cmd)
{
	t_token	*next;
	t_token	*token;

	token = *token_ptr;
	next = token->next;
	if (!next || !next->str || !next->str[0])
		return (ft_error(minishell, ERR_SYNTAX, ERR_SYNT_NEWLINE, NULL));
	ft_quotes_handle(minishell, next);
	ft_redirection_handler(minishell, cmd, token);
	if (minishell->exit_status != ERR_OPEN && minishell->exit_status != 0)
		return (GENERAL_ERROR);
	if (token->next)
		*token_ptr = token->next;
	return (SUCCESS);
}

int	ft_token_affect(t_minishell *minishell, t_cmd *cmd, t_token **token_ptr,
		int *i)
{
	t_token	*next;
	t_token	*token;

	token = *token_ptr;
	next = NULL;
	if (token->next)
		next = token->next;
	if (token->type == WORD || token->type == FLAG)
		cmd->args[(*i)++] = token->str;
	else if (token->type == CMD)
	{
		cmd->path = token->path;
		cmd->args[0] = token->str;
	}
	else if (token->type == OUT_CHEVRON || token->type == OUT_DCHEVRON
		|| token->type == IN_CHEVRON)
	{
		return (ft_simple_redirection(minishell, token_ptr, cmd));
	}
	else if (token->type == IN_DCHEVRON)
		if (ft_dchevron_treat(minishell, token, cmd, token_ptr) != SUCCESS)
			return (ERR_SYNTAX);
	return (SUCCESS);
}

// int	ft_cmd_lst_create(t_minishell *minishell)
// {
// 	t_token	*tok_current;
// 	t_cmd	*cmd_new;
// 	int		i;
// 	int		count;

// 	tok_current = minishell->head_token;
// 	while (tok_current)
// 	{
// 		i = 1;
// 		count = ft_token_word_count(tok_current);
// 		cmd_new = ft_cmd_new(minishell);
// 		if (!cmd_new)
// 			return (ft_error(minishell, MALLOC_FAIL, "Error malloc", NULL));
// 		cmd_new->args = ft_calloc_gc(count + 1, sizeof(char *), &minishell->gc);
// 		if (!cmd_new->args)
// 			return (ft_error(minishell, MALLOC_FAIL, "Error malloc", NULL));
// 		while (tok_current && tok_current->type != PIPE)
// 		{
// 			if (ft_token_affect(minishell, cmd_new, &tok_current, &i))
// 				return (GENERAL_ERROR);
// 			if (tok_current)
// 				tok_current = tok_current->next;
// 		}
// 		cmd_new->args[i] = NULL;
// 		if (!cmd_new->args[0] || !cmd_new->args[0][0])
// 		{
// 			if (tok_current)
// 				tok_current = tok_current->next;
// 			continue ;
// 		}
// 		if (!cmd_new->path)
// 			cmd_new->path = cmd_new->args[0];
// 		ft_cmd_add(minishell, cmd_new);
// 		if (tok_current)
// 			tok_current = tok_current->next;
// 	}
// 	ft_cmd_add(minishell, NULL);
// 	return (SUCCESS);
// }
