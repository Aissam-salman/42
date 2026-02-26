/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   output.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/06 13:40:37 by tibras            #+#    #+#             */
/*   Updated: 2026/02/26 09:01:48 by tibras           ###   ########.fr       */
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

void	ft_env_print_export_no_param(t_env *head, int fd)
{
	while (head)
	{
		ft_putstr_fd("export ", fd);
		ft_putstr_fd(head->name, fd);
		ft_putstr_fd("=", fd);
		if (head->content)
		{
			ft_putstr_fd("\"", fd);
			ft_putstr_fd(head->content, fd);
			ft_putstr_fd("\"", fd);
		}
		ft_putstr_fd("\n", fd);
		head = (t_env *)head->node.next;
	}
}
