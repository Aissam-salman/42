/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Server.cpp                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/19 12:06:07 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/22 11:09:29 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Server.hpp"
#include "../includes/irc.hpp"

Server::Server(int port, const std::string &pass)
    : _fd(-1), _port(port), _password(pass) {}

void Server::setup(void) {
  // create socket server  AF_INET ET PF_INET same
  _fd = socket(PF_INET, SOCK_STREAM, 0);
  if (_fd == -1) {
    std::cerr << "Error: socket: " << strerror(errno) << std::endl;
    return;
  }
  // handle address already in use in speed start, change bind() comportement
  int opt = 1;
  setsockopt(_fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

  // mode non bloquand
  fcntl(_fd, F_SETFL, O_NONBLOCK);

  // bind
  // defining server address
  struct sockaddr_in addr;
  memset(&addr, 0, sizeof(struct sockaddr_in));
  addr.sin_family = PF_INET;
  addr.sin_port = htons(static_cast<uint16_t>(_port));
  addr.sin_addr.s_addr = INADDR_ANY;

  // affect name to socket, bind socket to address
  if (bind(_fd, (struct sockaddr *)&addr, sizeof(addr)) == -1) {
    std::cerr << "Error: bind: " << strerror(errno) << std::endl;
    return;
  }

  // listen for Incoming Connections
  //  SOMAXCONN  socket max connection 128 , len of queue
  if (listen(_fd, SOMAXCONN) == -1) {
    std::cerr << "Error: listen: " << strerror(errno) << std::endl;
    return;
  }

  // poll
  struct pollfd poll_fd;
  poll_fd.fd = _fd;
  poll_fd.events = POLLIN;
  poll_fd.revents = 0;
  _fds.push_back(poll_fd);
}

void Server::acceptNewClient(void) {
  int clientFd = accept(_fd, NULL, NULL);
  if (clientFd == -1) {
    std::cerr << "Error: accept client: " << strerror(errno) << std::endl;
    return;
  }
  struct pollfd clientPfd;
  clientPfd.fd = clientFd;
  clientPfd.events = POLLIN;
  clientPfd.revents = 0;
  _fds.push_back(clientPfd);
  std::cout << "New client: connected fd: " << clientFd << std::endl;
  char ipStr[INET_ADDRSTRLEN];
  struct sockaddr_in client;
  inet_ntop(AF_INET, &client.sin_addr, ipStr, sizeof(ipStr));
  std::cout << "IP client: " << ipStr << std::endl;
  _clients.insert(std::make_pair<int, Client *>(
      clientFd, new Client(clientFd, std::string(ipStr))));
}

void Server::run(void) {
  setup();
  while (true) {
    // watch all fds
    int ret = poll(_fds.data(), _fds.size(), -1);
    if (ret == -1) {
      std::cerr << "Error: listen: " << strerror(errno) << std::endl;
      return;
    }
    if (ret == 0)
      continue;
    for (size_t i = 0; i < _fds.size(); i++) {
      // nothing to read in this fd
      if (_fds[i].revents == 0)
        continue;

      // new client
      if (_fds[i].fd == _fd) {
        acceptNewClient();
      } else {
        int fd = _fds[i].fd;
        // leave client
        if (_fds[i].revents & (POLLHUP | POLLERR | POLLNVAL)) {
          _fdToRemove.push_back(fd);
          continue;
        }
        // read msg from client
        if (_fds[i].revents & POLLIN)
          handleReadClient(fd);
        else if (_fds[i].revents & POLLOUT)
          handleWriteClient(fd);
      }
    }
    for (size_t i = 0; i < _fdToRemove.size(); i++) {
      deleteClient(_fdToRemove[i]);
    }
    _fdToRemove.clear();
  }
  close(_fd);
}

Server::~Server(void) {}

void Server::handleReadClient(int fd) {
  (void)fd;
  Client *client = _clients[fd];
  if (!client)
    return;
  char buffer[BUFFER_MSG] = {0};
  int bytes = recv(fd, buffer, sizeof(buffer) - 1, 0);
  // deconnexion or error
  if (bytes <= 0) {
    std::cout << "Client fd: " << fd << " disconnect" << std::endl;
    deleteClient(fd);
		return;
  } else {
    std::cout << "Message: " << buffer << std::endl;
  }
  client->appendRecvBuffer(buffer);
}

void Server::handleWriteClient(int fd) {
  (void)fd;
  std::cout << "write client" << std::endl;
}

void Server::deleteClient(int fd) {
  (void)fd;
  std::cout << "delete client" << std::endl;
	std::map<int, Client *>::iterator it = _clients.begin();
	std::map<int, Client *>::iterator ite = _clients.end();
	for (; it != ite; ++it){
		if (it->first == fd)
		{
			delete it->second;
			_clients.erase(it);
			break;
		}
	}
	for (size_t i = 0; i < _fds.size(); i++) {
		if (_fds[i].fd == fd) {
			_fds.erase(_fds.begin() + i);
		}
	}
}

void Server::handleMessage(Client *client, const IrcMessage &msg) {
  (void)client;
  (void)msg;
}

Client *Server::getClientByNickname(const std::string &nickname) {
  std::map<int, Client *>::const_iterator it = _clients.begin();
  std::map<int, Client *>::const_iterator ite = _clients.end();

  for (; it != ite; ++it) {
    if ((it->second)->getNickname() == nickname)
      return it->second;
  }
  return NULL;
}

Channel *Server::getChannel(const std::string &channelName) {
	std::map<std::string, Channel *>::const_iterator it = _channels.begin();
	std::map<std::string, Channel *>::const_iterator ite = _channels.end();
	for (; it != ite; ++it) {
		if (it->first == channelName)
			return it->second;
	}
	return NULL;
}

Channel *Server::getOrCreateChannel(const std::string &channelName) {
	Channel *ch = getChannel(channelName);
	if (!ch) {
		ch = new Channel(channelName);
	}
	return ch;
}

bool Server::isNicknameExist(const std::string &nickname) const {
  std::map<int, Client *>::const_iterator it = _clients.begin();
  std::map<int, Client *>::const_iterator ite = _clients.end();
  for (; it != ite; ++it) {
    if ((it->second)->getNickname() == nickname)
      return true;
  }
	return false;
}

void Server::sendToOne(int fd, const std::string &msg){
	std::cout << "FD: " << fd << " -> " << msg << std::endl;
}

void Server::sendToAll(const std::string &msg, Channel *ch, Client *exclude) {
	std::cout << "Send to all: " << ch->getName() << std::endl;
	std::cout << "Exclude " << exclude->getNickname() << std::endl;
	std::cout << msg << std::endl;

}

void Server::sendToChannel(const std::string &msg, Client *client) {
	std::cout << client->getNickname() << " send to channel." << std::endl;
	std::cout << msg << std::endl;
}

void Server::sendWelcome(Client *client) {
	std::cout << client->getNickname() << " Welcome" << std::endl;
}


