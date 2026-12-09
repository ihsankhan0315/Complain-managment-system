#ifndef CIVICFLOW_CITIZEN_HPP
#define CIVICFLOW_CITIZEN_HPP

#include <sstream>
#include <string>
#include "Interfaces.hpp"
#include "Person.hpp"

namespace CivicFlow {

class Citizen : public Person, public ISerializable {
private:
    std::string residentialAddress;
    std::string city;
    std::string registrationDate;
    static int nextIdCounter;

public:
    Citizen() = default;

    Citizen(const std::string& citizenId,
            const std::string& fullName,
            const std::string& email,
            const std::string& phoneNumber,
            const std::string& residentialAddress,
            const std::string& city,
            const std::string& registrationDate)
        : Person(citizenId.empty() ? generateNextId() : sanitizeField(citizenId),
                 sanitizeField(fullName),
                 sanitizeField(email),
                 sanitizeField(phoneNumber)),
          residentialAddress(sanitizeField(residentialAddress)),
          city(sanitizeField(city)),
          registrationDate(sanitizeField(registrationDate)) {}

    ~Citizen() override = default;

    static std::string generateNextId() {
        return "CIT-" + std::to_string(++nextIdCounter);
    }

    static void syncCounter(int val) {
        if (val > nextIdCounter) nextIdCounter = val;
    }

    std::string getRole() const override { return "Citizen"; }

    void displayProfile(std::ostream& os) const override {
        os << "[" << id << "] " << fullName << " (" << city << ") - " << email;
    }

    std::string getResidentialAddress() const { return residentialAddress; }
    std::string getCity() const { return city; }
    std::string getRegistrationDate() const { return registrationDate; }

    void setResidentialAddress(const std::string& addr) { residentialAddress = sanitizeField(addr); }
    void setCity(const std::string& c) { city = sanitizeField(c); }
    void setRegistrationDate(const std::string& d) { registrationDate = sanitizeField(d); }

    std::string serialize() const override {
        return sanitizeField(id) + "|" + sanitizeField(fullName) + "|" + sanitizeField(email) + "|" +
               sanitizeField(phoneNumber) + "|" + sanitizeField(residentialAddress) + "|" +
               sanitizeField(city) + "|" + sanitizeField(registrationDate);
    }

    static Citizen deserialize(const std::string& line) {
        std::stringstream ss(line);
        std::string f[7];
        for (int i = 0; i < 7; ++i) {
            if (!std::getline(ss, f[i], '|')) {
                if (i == 6) { f[6] = ""; break; }
                throw FileStorageException("Corrupt Citizen record line.");
            }
        }
        return Citizen(f[0], f[1], f[2], f[3], f[4], f[5], f[6]);
    }

    std::string toJson() const override {
        auto esc = [](const std::string& s) {
            std::string o;
            for (char ch : s) {
                if (ch == '"') o += "\\\"";
                else if (ch == '\\') o += "\\\\";
                else o += ch;
            }
            return o;
        };
        return "{\"id\":\"" + esc(id) + "\",\"citizenId\":\"" + esc(id) +
               "\",\"fullName\":\"" + esc(fullName) + "\",\"email\":\"" + esc(email) +
               "\",\"phoneNumber\":\"" + esc(phoneNumber) +
               "\",\"residentialAddress\":\"" + esc(residentialAddress) +
               "\",\"city\":\"" + esc(city) +
               "\",\"registrationDate\":\"" + esc(registrationDate) + "\"}";
    }
};

inline int Citizen::nextIdCounter = 1008;

} // namespace CivicFlow

#endif
