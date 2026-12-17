/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Dog.cpp                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: alamjada <alamjada@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/04/17 21:14:36 by alamjada          #+#    #+#             */
/*   Updated: 2026/04/19 13:43:11 by alamjada         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Dog.hpp"
#include "AAnimal.hpp"
#include <iostream>
#include <string>

Dog::Dog(void) : AAnimal() {
  std::cout << "Default Constructor Dog" << std::endl;
  this->_type = "Dog";
  this->_brain = new Brain();
}

Dog::Dog(Dog const &src) : AAnimal() {
  std::cout << "Copy Constructor Dog" << std::endl;
  // *this = src;
  this->_brain = NULL;
  if (src._brain)
    this->_brain = new Brain(*src._brain);
  this->_type = src._type;
}

Dog &Dog::operator=(Dog const &rhs) {
  std::cout << "Assignment operator Dog" << std::endl;
  if (this != &rhs) {
    if (this->_brain) {
      delete this->_brain;
      this->_brain = NULL;
    }
    this->_brain = new Brain(*rhs._brain);
    this->_type = rhs._type;
  }
  return *this;
}

Dog::~Dog(void) {
  std::cout << "Destructor Dog" << std::endl;
  delete this->_brain;
}

void Dog::makeSound(void) const { std::cout << "Dog: WHouuuffff" << std::endl; }
