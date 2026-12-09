#ifndef CIVICFLOW_PERSON_HPP
#define CIVICFLOW_PERSON_HPP

#include <iostream>
#include <string>
#include "Exceptions.hpp"

namespace CivicFlow {

// Abstract Base Class demonstrating Encapsulation, Constructors/Destructors,
// Access Modifiers, Virtual Polymorphism, and Operator Overloading.
class Person {
protected:
    std::string id;
    std::string fullName;
    std::string email;
    std::string phoneNumber;

public:
    Person() = default;

    Person(const std::string& id,
           const std::string& fullName,
           const std::string& email,
           const std::string& phoneNumber)
        : id(id), fullName(fullName), email(email), phoneNumber(phoneNumber) {
        if (fullName.empty()) {
            throw ValidationException("Person fullName cannot be empty.");
        }
    }

    virtual ~Person() = default;

    // Pure virtual functions making Person an abstract class
    virtual std::string getRole() const = 0;
    virtual void displayProfile(std::ostream& os) const = 0;

    // Getters & Setters (Encapsulation)
    std::string getId() const { return id; }
    std::string getFullName() const { return fullName; }
    std::string getEmail() const { return email; }
    std::string getPhoneNumber() const { return phoneNumber; }

    void setFullName(const std::string& name) {
        if (name.empty()) throw ValidationException("Full name cannot be empty.");
        fullName = name;
    }
    void setEmail(const std::string& mail) {
        if (mail.find('@') == std::string::npos) {
            throw ValidationException("Invalid email format: " + mail);
        }
        email = mail;
    }
    void setPhoneNumber(const std::string& phone) { phoneNumber = phone; }

    // Operator Overloading (==)
    bool operator==(const Person& other) const {
        return id == other.id;
    }

    // Friend stream insertion operator
    friend std::ostream& operator<<(std::ostream& os, const Person& p) {
        p.displayProfile(os);
        return os;
    }
};

} // namespace CivicFlow

#endif
