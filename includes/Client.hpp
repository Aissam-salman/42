/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Client.hpp                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/19 11:04:11 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/19 11:20:24 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#pragma once
#include <string>

class Client {
	private:
		int fd;
		std::string _nickname;
		std::string _username;
		std::string _realHostname;
		std::string _hostname;
		std::string _recvBuffer;
		std::string _sendBuffer;
		bool _passwordOk;
		bool _nicknameOk;
		bool _usernameOk;
		bool _isRegistered;

	public:
		Client(int fd, std::string const &hostname);

		// getter, setters
		// append to recv and send buffer
		//

};
