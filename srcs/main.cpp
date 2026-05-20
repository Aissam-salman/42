/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/14 18:43:55 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/20 14:52:40 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Server.hpp"
#include "irc.hpp"
#include <ios>
#include <iostream>

int main(int ac, char **av) {
  if (ac != 3) {
    std::cerr << ERR_PARAMS << std::endl;
    return 1;
  }
  std::string portString = av[1];
  if (portString.size() > 12) {
    std::cerr << "Error: port max is uint16_max" << std::endl;
    return 1;
  }
  int port;
  std::istringstream(portString) >> port;
  if (!isValidPort(port)) {
    std::cerr << "Error: invalid port" << std::endl;
    return 1;
  }
  std::string pass = av[2];
  if (!isValidPassword(pass)) {
    std::cerr << "Error: invalid password" << std::endl;
    return 1;
  }

	Server serv = Server(port, pass);
	serv.run();

  return 0;
}
