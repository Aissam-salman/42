/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Client.cpp                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/20 16:13:00 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/22 12:32:41 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "../includes/irc.hpp"
#include <cerrno>
#include <cstddef>
#include <sys/socket.h>

Client::Client(int fd, const std::string &hostname) {
  this->_fd = fd;
  this->_hostname = hostname;
}

Client::~Client(void) {}

const std::string &Client::getNickname(void) const { return this->_nickname; }

const std::string &Client::getUsername(void) const { return this->_username; }

const std::string &Client::getRealname(void) const { return this->_realname; }

const std::string &Client::getHostname(void) const { return this->_hostname; }

void Client::setNickname(const std::string &nickname) {
  this->_nickname = nickname;
}

void Client::setUsername(const std::string &username) {
  this->_username = username;
}

void Client::setRealname(const std::string &realname) {
  this->_realname = realname;
}

void Client::setHostname(const std::string &hostname) {
  this->_hostname = hostname;
}

void Client::appendRecvBuffer(char *msg) { _recvBuffer.append(msg); }

void Client::appendSendBuffer(const std::string &msg) { _sendBuffer.append(msg); }

bool Client::isPassworOk(void) { return _passwordOk; }

bool Client::isNicknameOk(void) { return _nicknameOk; }

bool Client::isUsernameOk(void) { return _usernameOk; }

bool Client::isRegistered(void) { return _isRegistered; }

void Client::setPasswordOk(bool val) { this->_passwordOk = val; }

void Client::setNicknameOk(bool val) { this->_nicknameOk = val; }
void Client::setUsernameOk(bool val) { this->_usernameOk = val; }
void Client::setIsregistered(bool val) { this->_isRegistered = val; }

bool Client::checkRegister(void) {
  if (_passwordOk && _usernameOk && _nicknameOk) {
    this->_isRegistered = true;
    return true;
  }
  this->_isRegistered = false;
  return false;
}

bool Client::hasCompleteMsg(void) const {
  size_t pos = _recvBuffer.find("\r\n");
  if (pos == std::string::npos) {
    pos = _recvBuffer.find('\n');
  }
  if (pos == std::string::npos)
    return false;
  return true;
}

std::string Client::extractMsg(void) {
  std::string msg;
  size_t pos = _recvBuffer.find("\r\n");
  size_t add = 2;
  if (pos == std::string::npos) {
    pos = _recvBuffer.find('\n');
    add = 1;
  }
  if (pos == std::string::npos)
    return NULL;
  msg = _recvBuffer.substr(0, pos);
  if (!msg.empty() && msg[msg.size() - 1] == '\r')
    msg.erase(msg.size() - 1);
  _recvBuffer = _recvBuffer.substr(pos + add);
  return msg;
}

bool Client::hasCurrentSend(void) const {
	return false;
}

int Client::flush(void) {
	if (_sendBuffer.empty())
		return 0;
	size_t s = send(_fd, _sendBuffer.c_str(), _sendBuffer.size(), MSG_NOSIGNAL);
	if (s <= 0) {
		// no ready to write
		if (errno == EAGAIN || errno == EWOULDBLOCK)
			return 0;
		return -1;
	}
	// remove part writed by send()
	_sendBuffer = _sendBuffer.substr(s);
	return 0;
}
