/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   export_utils.c                                     :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/26 09:03:05 by tibras            #+#    #+#             */
/*   Updated: 2026/02/27 11:40:17 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

void	ft_export_arr_qsort(t_env **arr, int env_size)
{
	int		index;
	t_env	*current;
	t_env	*tmp;

	current = arr[0];
	index = 0;
	while (index < env_size - 1)
	{
		if (ft_strcmp(arr[index]->name, arr[index + 1]->name) > 0)
		{
			tmp = arr[index];
			arr[index] = arr[index + 1];
			arr[index + 1] = tmp;
			index = 0;
		}
		index++;
	}
}

void	ft_export_arr_print(t_env **arr, int env_size, int fd)
{
	int	i;

	i = 0;
	while (i < env_size)
	{
		ft_putstr_fd("export ", fd);
		ft_putstr_fd(arr[i]->name, fd);
		ft_putstr_fd("=", fd);
		ft_putchar_fd('\"', fd);
		if (arr[i]->content)
			ft_putstr_fd(arr[i]->content, fd);
		ft_putchar_fd('\"', fd);
		ft_putstr_fd("\n", fd);
		i++;
	}
}
t_env	**ft_export_duplicate(t_minishell *minishell, int env_size)
{
	t_env	**arr;
	t_env	*head_env;
	int		index;

	env_size = ft_lstsize((t_list *)minishell->head_env);
	head_env = minishell->head_env;
	arr = ft_calloc_gc(env_size, sizeof(t_env *), &minishell->gc);
	if (!arr)
		return (NULL);
	index = 0;
	while (head_env)
	{
		arr[index] = head_env;
		index++;
		head_env = (t_env *)head_env->node.next;
	}
	return (arr);
}

// ON DOIT TRIER UNE LISTE CHAINEE PAR ORDRE ALPHABETIQUE EN FONCTION DE KEY
void	ft_export_null(t_minishell *minishell, int fd)
{
	int		env_size;
	t_env	**arr;

	if (!minishell->head_env)
		return ;
	env_size = ft_lstsize((t_list *)minishell->head_env);
	if (env_size < 1)
		return;
	arr = ft_export_duplicate(minishell, env_size);
	if (!arr)
	{
		ft_error(NULL, MALLOC_FAIL, "Error malloc creating env arr", NULL);
		return;
	}
	ft_export_arr_qsort(arr, env_size);
	ft_export_print(arr, env_size, fd);
}
