/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   env_print.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/06 13:40:37 by tibras            #+#    #+#             */
/*   Updated: 2026/02/26 12:57:33 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

void	ft_env_print(t_env *head, int fd)
{
	while (head)
	{
		if (head->content)
		{
			ft_putstr_fd(head->name, fd);
			ft_putstr_fd("=", fd);
			ft_putstr_fd(head->content, fd);
			ft_putstr_fd("\n", fd);
		}
		head = (t_env *)head->node.next;
	}
}

void	ft_export_print(t_env *head, int fd)
{
	while (head)
	{
		ft_putstr_fd("export ", fd);
		ft_putstr_fd(head->name, fd);
		ft_putstr_fd("=", fd);
		ft_putchar_fd('\"', fd);
		if (head->content)
			ft_putstr_fd(head->content, fd);
		ft_putchar_fd('\"', fd);
		ft_putstr_fd("\n", fd);
		head = (t_env *)head->node.next;
	}
}

void	ft_export_null(t_minishell *minishell, int fd)
{
	t_list *gc_export;

	gc_export = NULL;
	ft_export_sort(minishell, minishell->head_env, gc_export, fd);
	ft_gc_free_all(&gc_export);
}
