/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: salman <alamjada@student.42.fr>            +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/10/12 11:57:24 by salman            #+#    #+#             */
/*   Updated: 2026/10/12 12:21:29 by salman           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "ft_ls.h"
#include "ft_printf.h"
#include "libft.h"
#include <dirent.h>

void sort_by(void **lst, void *(*f)(void *)) {
	(void) lst;
	(void) f;
	return f;
}

int main(int ac, char **av) {
  (void)av;

  t_list *lst = NULL;
  if (ac == 1) {
    DIR *curr_dir = opendir(".");
    if (!curr_dir) {
      ft_putendl_fd("Error: serious", 2);
      exit(EXIT_CODE_MAJOR);
    }
    struct dirent *dp = NULL;
    while ((dp = readdir(curr_dir)) != NULL) {
      int len = ft_strlen(dp->d_name);
      void *name = malloc(len + 1);
      if (!name)
        exit(EXIT_CODE_MAJOR);
      ft_memcpy(name, dp->d_name, len);
      t_list *new_node = ft_lstnew(name);
      ft_lstadd_back(&lst, new_node);
      // TODO:
      //  sort by octets, ascii order
      //  print 🖨️
    }

    t_list *cur = lst;
    while (cur) {
      char *name = cur->content;
      ft_printf("%s\n", name);
      cur = cur->next;
    }

    closedir(curr_dir);
  }
  return SUCCESS;
}
