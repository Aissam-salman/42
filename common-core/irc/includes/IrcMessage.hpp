/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   IrcMessage.hpp                                     :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/22 11:24:22 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/22 12:09:21 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#pragma once

#include <string>
#include <vector>

struct IrcMessage {
	std::string prefix;
	std::string cmd;
	std::vector<std::string> params;
};

IrcMessage parseMsg(const std::string &data);
