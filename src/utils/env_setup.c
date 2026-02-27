/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   env_setup.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: fardeau <fardeau@student.42.fr>            +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/12 19:32:38 by fardeau           #+#    #+#             */
/*   Updated: 2026/02/27 19:28:55 by fardeau          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "errors.h"
#include "minishell.h"

static int	ft_fill_env(t_minishell *minishell, t_env *new, char *str)
{
	char	*separator;

	new->str = ft_strdup_gc(str, &minishell->gc_global);
	if (!new->str)
		return (ft_error(minishell, MALLOC_FAIL, ERR_MALLOC_ENV, NULL));
	separator = ft_strchr(str, '=');
	if (separator)
	{
		new->name = ft_substr_gc(str, 0, separator - str, &minishell->gc_global);
		new->content = ft_strdup_gc(separator + 1, &minishell->gc_global);
		if (!new->name || !new->content)
			return (ft_error(minishell, MALLOC_FAIL, ERR_MALLOC_ENV, NULL));
	}
	else
	{
		new->name = ft_strdup_gc(str, &minishell->gc_global);
		new->content = NULL;
		if (!new->name)
			return (ft_error(minishell, MALLOC_FAIL, ERR_MALLOC_ENV, NULL));
	}
	return (SUCCESS);
}

t_env	*ft_env_new(t_minishell *minishell, char *str)
{
	t_env	*new;

	new = ft_calloc_gc(1, sizeof(t_env), &minishell->gc_global);
	if (!new)
	{
		ft_error(NULL, MALLOC_FAIL, ERR_MALLOC_ENV, NULL);
		return (NULL);
	}
	if (ft_fill_env(minishell, new, str) == GENERAL_ERROR)
	{
		ft_error(NULL, MALLOC_FAIL, ERR_MALLOC_ENV, NULL);
		return (NULL);
	}
	return (new);
}

// AJOUTE LE NOEUD ENV A LA LISTE (generic ft_lstadd_back)
int	ft_env_add(t_minishell *minishell, t_env *new_env)
{
	if (!minishell || !new_env)
		return (GENERAL_ERROR);
	ft_lstadd_back((t_list **)&minishell->head_env, (t_list *)new_env);
	return (SUCCESS);
}

// TROUVE UN ENV A PARTIR DU NOM
t_env	*ft_env_find(t_env *head_env, char *to_find)
{
	while (head_env)
	{
		if (ft_strcmp(head_env->name, to_find) == 0)
			return (head_env);
		head_env = (t_env *)head_env->node.next;
	}
	return (NULL);
}

int	ft_env_setup(t_minishell *minishell, char **envp)
{
	int		i;
	t_env	*new;

	i = 0;
	while (envp[i])
	{
		new = ft_env_new(minishell, envp[i]);
		if (!new)
			ft_exit(minishell, GENERAL_ERROR, ERR_SETUP_ENV);
		if (ft_env_add(minishell, new))
			ft_exit(minishell, GENERAL_ERROR, ERR_SETUP_ENV);
		i++;
	}
	if (ft_env_find(minishell->head_env, "_") == NULL)
		ft_env_add(minishell, ft_env_new(minishell, "_=/usr/bin/env"));
	if (ft_env_find(minishell->head_env, "PWD") == NULL)
		ft_env_add(minishell, ft_env_new(minishell, ft_strjoin_free("PWD=",
					getcwd(NULL, 0), SECOND)));
	if (ft_env_find(minishell->head_env, "OLDPWD") == NULL)
		ft_env_add(minishell, ft_env_new(minishell, "OLDPWD"));
	return (SUCCESS);
}
