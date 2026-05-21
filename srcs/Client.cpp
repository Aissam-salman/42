/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Client.cpp                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/20 16:13:00 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/21 13:34:59 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "../includes/irc.hpp"

Client::Client(int fd, const std::string &hostname){
	this->_fd = fd;
	this->_hostname = hostname;
}

Client::~Client(void) {}

const std::string &Client::getNickname(void) const {
	return this->_nickname;
}

const std::string &Client::getUsername(void) const {
	return this->_username;
}

const std::string &Client::getRealname(void) const {
	return this->_realname;
}

const std::string &Client::getHostname(void) const {
	return this->_hostname;
}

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

void Client::appendRecvBuffer(char *msg) {
	_recvBuffer.append(msg);
}

void Client::appendSendBuffer(char *msg) {
	_sendBuffer.append(msg);
}

bool Client::isPassworOk(void) {
	return _passwordOk;
}

bool Client::isNicknameOk(void) {
	return _nicknameOk;
}

bool Client::isUsernameOk(void) {
	return _usernameOk;
}

bool Client::isRegistered(void) {
	return _isRegistered;
}

void Client::setPasswordOk(bool val) {
	this->_passwordOk = val;
}

void Client::setNicknameOk(bool val) {
	this->_nicknameOk = val;
}
void Client::setUsernameOk(bool val) {
	this->_usernameOk = val;
}
void Client::setIsregistered(bool val) {
	this->_isRegistered = val;
}

bool Client::checkRegister(void) {
	if (_passwordOk && _usernameOk && _nicknameOk) {
		this->_isRegistered = true;
		return true;
	}
	this->_isRegistered = false;
	return false;
}
