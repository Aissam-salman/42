/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   utils.cpp                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/20 14:18:37 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/21 13:35:42 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "../includes/irc.hpp"
#include <cctype>
#include <cstddef>

bool isValidPort(int port) {
	if (port <= 0 || port > 65535)
		return false;
	return true;
}

bool isValidPassword(const std::string & pass) {
	if (pass.empty()) {
		return false;
	}
	if (pass.size() < 3)
		return false;
	if (pass.find(' ') != std::string::npos)
		return false;
	for (size_t i = 0; i < pass.size(); i++) {
		if (!std::isprint(pass[i])) {
			return false;
		}
	}
	return true;
}

