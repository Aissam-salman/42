/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   unset.c                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/13 20:42:27 by alamjada          #+#    #+#             */
/*   Updated: 2026/02/26 09:40:31 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

void	ft_env_delone(t_env **head_env, char *target_name)
{
	t_env	*head;
	t_env	*prev;

	prev = NULL;
	head = *head_env;
	while (head)
	{
		if (ft_strcmp(head->name, target_name) == 0 && ft_strcmp(head->name,
				(*head_env)->name) == 0)
		{
			*head_env = (t_env *)head->node.next;
			head->node.next = NULL;
			return ;
		}
		else if (ft_strcmp(head->name, target_name) == 0)
		{
			prev->node.next = head->node.next;
			return ;
		}
		prev = head;
		head = (t_env *)head->node.next;
	}
}

void	ft_unset(t_env **head_env, char **args)
{
	int	i;

	if (!args || !*args || !args[1])
		return ;
	i = 0;
	while (args[i])
	{
		ft_env_delone(head_env, args[i]);
		i++;
	}
}
