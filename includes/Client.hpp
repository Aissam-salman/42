/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Client.hpp                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/19 11:04:11 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/22 12:29:16 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#pragma once
#include "irc.hpp"
#include <string>

class Client {
	private:
		int _fd;
		std::string _nickname;
		std::string _username;
		std::string _realname;
		std::string _hostname;
		std::string _recvBuffer;
		std::string _sendBuffer;
		bool _passwordOk;
		bool _nicknameOk;
		bool _usernameOk;
		bool _isRegistered;

	public:
		Client(int fd, const std::string &hostname);
		~Client(void);

		void appendRecvBuffer(char msg[BUFFER_MSG]);
		void appendSendBuffer(const std::string &msg);

		const std::string &getNickname(void) const;
		const std::string &getUsername(void) const;
		const std::string &getRealname(void) const;
		const std::string &getHostname(void) const;
		void setNickname(const std::string &nickname);
		void setUsername(const std::string &username);
		void setRealname(const std::string &realname);
		void setHostname(const std::string &hostname);

		bool isPassworOk(void);
		bool isNicknameOk(void);
		bool isUsernameOk(void);
		bool isRegistered(void);

		void setPasswordOk(bool val);
		void setNicknameOk(bool val);
		void setUsernameOk(bool val);
		void setIsregistered(bool val);
		
		bool checkRegister(void);

		bool hasCompleteMsg(void) const;
		std::string extractMsg(void);

		bool hasCurrentSend(void) const;
		int flush(void);
};
