/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   utils.cpp                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/20 14:18:37 by alamjada          #+#    #+#             */
/*   Updated: 2026/05/22 11:42:09 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "../includes/irc.hpp"
#include "IrcMessage.hpp"
#include <cctype>
#include <cstddef>

bool isValidPort(int port) {
  if (port <= 0 || port > 65535)
    return false;
  return true;
}

bool isValidPassword(const std::string &pass) {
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

IrcMessage parseMsg(const std::string &data) {
  IrcMessage msg;
  std::string line = data;

  // remove \r and \n in end
  while (!line.empty() &&
         (line[line.size() - 1] == '\r' || line[line.size() - 1] == '\n')) {
    line.erase(line.size() - 1);
  }

  if (line.empty())
    return msg;
  // prefix
  size_t pos = 0;
  if (line[pos] == ':') {
    // separator space
    size_t sep = line.find(' ', 1);
    if (sep == std::string::npos)
      return msg;

    // substring after : and before space
    msg.prefix = line.find(pos + 1, sep - 1);

    pos = sep + 1;
    // skip space after prefix
    while (pos < line.size() && line[pos] == ' ')
      pos++;
  }
  // cmd
  size_t sep = line.find(' ', pos);
  if (sep == std::string::npos) {
    msg.cmd = line.substr(pos);
  } else {
    msg.cmd = line.substr(pos, sep - pos);
    pos = sep + 1;
    // skip space after cmd
    while (pos < line.size() && line[pos] == ' ')
      pos++;
    // params
    while (pos < line.size()) {
      if (line[pos] == ':') {
        msg.params.push_back(line.substr(pos + 1));
        break;
      }
      sep = line.find(' ', pos);
      if (sep == std::string::npos) {
        msg.params.push_back(line.substr(pos));
        break;
      }
      msg.params.push_back(line.substr(pos, sep - pos));
      pos = sep + 1;
      // skip space after param
      while (pos < line.size() && line[pos] == ' ')
        pos++;
    }
  }
  for (size_t i = 0; i < msg.cmd.size(); i++) {
    msg.cmd[i] = std::toupper(msg.cmd[i]);
  }
  return msg;
}
