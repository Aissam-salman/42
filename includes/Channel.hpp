/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Channel.hpp                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/22 10:55:09 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/22 11:11:57 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#pragma once
#include <set>
#include <string>

class Channel {
	private:
		std::string _name;
		std::string _topic;
		std::set<Client *> _members;
		std::set<Client *> _operators;
		//handle mode
	public:
		Channel(const std::string &name);
		~Channel(void);

		const std::string &getName(void) const;
};
