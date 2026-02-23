/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   env_setup_utils.c                                  :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/23 12:33:36 by alamjada          #+#    #+#             */
/*   Updated: 2026/02/23 12:34:01 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

int	ft_fill_env(t_minishell *minishell, t_env *new, char *str)
{
	char	*separator;

	separator = ft_strchr(str, '=');
	if (separator)
	{
		new->name = ft_substr_gc(str, 0, separator - str, &minishell->gc);
		new->content = ft_strdup_gc(separator + 1, &minishell->gc);
		if (!new->name || !new->content) 
			return (GENERAL_ERROR);
	}
	else
	{
		new->name = ft_strdup_gc(str, &minishell->gc);
		new->content = NULL;
		if (!new->name)
			return (GENERAL_ERROR);
	}
	return (SUCCESS);
}
