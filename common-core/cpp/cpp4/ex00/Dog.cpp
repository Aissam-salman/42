/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Dog.cpp                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/04/17 21:14:36 by alamjada          #+#    #+#             */
/*   Updated: 2026/04/19 13:42:14 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Dog.hpp"
#include "Animal.hpp"
#include <iostream>
#include <string>

Dog::Dog(void) : Animal() {
  std::cout << "Default Constructor Dog" << std::endl;
  this->_type = "Dog";
}

Dog::Dog(Dog const &src) : Animal() {
  std::cout << "Copy Constructor Dog" << std::endl;
  *this = src;
}

Dog &Dog::operator=(Dog const &rhs) {
  std::cout << "Assignment operator Dog" << std::endl;
  if (this != &rhs) {
    this->_type = rhs._type;
  }
  return *this;
}

Dog::~Dog(void) { std::cout << "Destructor Dog" << std::endl; }

void Dog::makeSound(void) const { std::cout << "Dog: WHouuuffff" << std::endl; }
