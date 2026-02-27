/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   export.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/12 20:27:53 by fardeau           #+#    #+#             */
/*   Updated: 2026/02/27 11:36:29 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

int	ft_env_format_check(char *str)
{
	if (str[0] == '_')
		return (SUCCESS);
	if (!ft_isalpha(str[0]))
		return (GENERAL_ERROR);
	return (SUCCESS);
}

int	ft_create_or_update_env(t_minishell *minishell, char *str)
{
	t_env	*new;
	t_env	*old;

	new = ft_env_new(minishell, str);
	if (!new)
		return (ft_error(minishell, MALLOC_FAIL, ERR_MALLOC_EXPORT, NULL));
	old = ft_env_find(minishell->head_env, new->name);
	if (!old)
	{
		if (ft_env_add(minishell, new) == GENERAL_ERROR)
			return (ft_error(minishell, GENERAL_ERROR, ERR_ADD_EXPORT, NULL));
	}
	else
		old->content = new->content;
	return (SUCCESS);
}

int	ft_is_valid_key_env(char *str)
{
	int	i;

	i = 0;
	while (str[i] && str[i] != '=')
	{
		if (str[i] == '-')
			return (GENERAL_ERROR);
		i++;
	}
	return (SUCCESS);
}

int	ft_export(t_minishell *minishell, int fd, char **args)
{
	int	i;

	if (!args || !*args || !args[1])
		return (ft_export_null(minishell, fd), SUCCESS);
	i = 1;
	while (args[i])
	{
		if (args[i] && (ft_is_valid_key_env(args[i]) == 1 || ft_is_only(args[i],
					ft_isdigit) || (args[i][0] == '=' && !args[i][1])))
			ft_error(minishell, GENERAL_ERROR,
				ft_strjoin_gc(ERR_EXPORT_PFX, args[i], &minishell->gc_tmp),
				ERR_INVALID_ID);
		else if (ft_env_format_check(args[i]) == SUCCESS)
			ft_create_or_update_env(minishell, args[i]);
		i++;
	}
	return (minishell->exit_status);
}
