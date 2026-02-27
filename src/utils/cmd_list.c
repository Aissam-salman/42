/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   cmds_utils.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/23 12:52:37 by tibras            #+#    #+#             */
/*   Updated: 2026/02/26 09:38:09 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

t_cmd	*ft_cmd_new(t_minishell *minishell)
{
	t_cmd	*new;

	new = ft_calloc_gc(1, sizeof(t_cmd), &minishell->gc_line);
	if (!new)
		return (NULL);
	new->args = NULL;
	new->infd = STDIN_FILENO;
	new->outfd = STDOUT_FILENO;
	return (new);
}

int	ft_cmd_size(t_cmd *cmd_head)
{
	return (ft_lstsize((t_list *)cmd_head));
}

int	ft_cmd_add(t_minishell *minishell, t_cmd *to_add)
{
	if (!minishell || !to_add)
		return (GENERAL_ERROR);
	ft_lstadd_back((t_list **)&minishell->head_cmd, (t_list *)to_add);
	return (SUCCESS);
}
