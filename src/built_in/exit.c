/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   exit.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: tibras <tibras@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/02/13 19:44:40 by alamjada          #+#    #+#             */
/*   Updated: 2026/02/28 10:01:34 by tibras           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minishell.h"

// A MODIFIER : FAUT CHECK AVEC UN UNSIGNED LONG LONG SI CA DEPASSE UN LONG
// REVENIR DESSUS
long	ft_atoi_safe(const char *nptr, long *res)
{
	long long	nbr;
	int			sign;

	if (!nptr)
		return (-1);
	while (ft_isspace((unsigned char)*nptr))
		nptr++;
	sign = 1;
	if (*nptr == '-' || *nptr == '+')
	{
		if (*nptr == '-')
			sign = -1;
		nptr++;
	}
	if (!ft_isdigit(*nptr))
		return (GENERAL_ERROR);
	nbr = 0;
	while (ft_isdigit((unsigned char)*nptr))
	{
		nbr = nbr * 10 + (*nptr - '0');
		nptr++;
	}
	*res = (long)nbr * sign;
	if (*res < LONG_MIN || *res > LONG_MAX)
		return (GENERAL_ERROR);
	return (SUCCESS);
}

void	ft_buildin_exit(t_minishell *minishell, char **args)
{
	long	code;
	int		i;

	i = 0;
	while (args[i])
		i++;
	close_all_fds(minishell);
	ft_putendl_fd("exit", STDIN_FILENO);
	if (ft_atoi_safe(args[1], &code) == GENERAL_ERROR)
	{
		ft_error(minishell, ERR_SYNTAX, args[1], ERR_NUMERIC_ARG);
		ft_exit(minishell, ERR_SYNTAX, NULL);
	}
	else if (i > 2)
	{
		ft_error(minishell, GENERAL_ERROR, ERR_EXIT_PFX, ERR_TOO_MANY_ARGS);
		return ;
	}
	else if (i == 1)
		code = minishell->exit_status;
	ft_exit(minishell, code % 256, NULL);
}
