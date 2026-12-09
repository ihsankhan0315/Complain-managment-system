#ifndef CIVICFLOW_EMPLOYEE_HPP
#define CIVICFLOW_EMPLOYEE_HPP

#include <sstream>
#include <string>
#include "Interfaces.hpp"
#include "Person.hpp"

namespace CivicFlow {

class Employee : public Person, public ISerializable {
protected:
    std::string designation;
    std::string departmentId;
    std::string departmentName;
    std::string joiningDate;
    std::string employmentStatus;
    int assignedTasksCount = 0;
    int resolvedTasksCount = 0;
    static int nextEmpCounter;

public:
    Employee() = default;

    Employee(const std::string& empId,
             const std::string& fullName,
             const std::string& designation,
             const std::string& departmentId,
             const std::string& departmentName,
             const std::string& phoneNumber,
             const std::string& email,
             const std::string& joiningDate,
             const std::string& employmentStatus = "Active",
             int assigned = 0,
             int resolved = 0)
        : Person(empId.empty() ? generateNextId() : sanitizeField(empId),
                 sanitizeField(fullName),
                 sanitizeField(email),
                 sanitizeField(phoneNumber)),
          designation(sanitizeField(designation)),
          departmentId(sanitizeField(departmentId)),
          departmentName(sanitizeField(departmentName)),
          joiningDate(sanitizeField(joiningDate)),
          employmentStatus(sanitizeField(employmentStatus)),
          assignedTasksCount(assigned),
          resolvedTasksCount(resolved) {}

    ~Employee() override = default;

    static std::string generateNextId() {
        return "EMP-" + std::to_string(++nextEmpCounter);
    }

    static void syncCounter(int val) {
        if (val > nextEmpCounter) nextEmpCounter = val;
    }

    std::string getRole() const override { return "Employee"; }

    void displayProfile(std::ostream& os) const override {
        os << "[" << id << "] " << fullName << " - " << designation
           << " (" << departmentName << ") [" << employmentStatus << "]";
    }

    std::string getDesignation() const { return designation; }
    std::string getDepartmentId() const { return departmentId; }
    std::string getDepartmentName() const { return departmentName; }
    std::string getJoiningDate() const { return joiningDate; }
    std::string getEmploymentStatus() const { return employmentStatus; }
    int getAssignedTasksCount() const { return assignedTasksCount; }
    int getResolvedTasksCount() const { return resolvedTasksCount; }

    void setDesignation(const std::string& d) { designation = sanitizeField(d); }
    void setJoiningDate(const std::string& d) { joiningDate = sanitizeField(d); }
    void incrementAssigned() { ++assignedTasksCount; }
    void incrementResolved() { ++resolvedTasksCount; }
    void setEmploymentStatus(const std::string& status) { employmentStatus = sanitizeField(status); }
    void setDepartment(const std::string& dId, const std::string& dName) {
        departmentId = sanitizeField(dId);
        departmentName = sanitizeField(dName);
    }

    std::string serialize() const override {
        return sanitizeField(id) + "|" + sanitizeField(fullName) + "|" +
               sanitizeField(designation) + "|" + sanitizeField(departmentId) + "|" +
               sanitizeField(departmentName) + "|" + sanitizeField(phoneNumber) + "|" +
               sanitizeField(email) + "|" + sanitizeField(joiningDate) + "|" +
               sanitizeField(employmentStatus) + "|" +
               std::to_string(assignedTasksCount) + "|" + std::to_string(resolvedTasksCount);
    }

    static Employee deserialize(const std::string& line) {
        std::stringstream ss(line);
        std::string f[11];
        for (int i = 0; i < 11; ++i) {
            if (!std::getline(ss, f[i], '|')) {
                throw FileStorageException("Corrupt Employee record line.");
            }
        }
        return Employee(f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8],
                        std::stoi(f[9]), std::stoi(f[10]));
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
        return "{\"id\":\"" + esc(id) + "\",\"employeeId\":\"" + esc(id) +
               "\",\"fullName\":\"" + esc(fullName) +
               "\",\"designation\":\"" + esc(designation) +
               "\",\"departmentId\":\"" + esc(departmentId) +
               "\",\"departmentName\":\"" + esc(departmentName) +
               "\",\"phoneNumber\":\"" + esc(phoneNumber) +
               "\",\"email\":\"" + esc(email) +
               "\",\"joiningDate\":\"" + esc(joiningDate) +
               "\",\"employmentStatus\":\"" + esc(employmentStatus) +
               "\",\"assignedTasksCount\":" + std::to_string(assignedTasksCount) +
               ",\"resolvedTasksCount\":" + std::to_string(resolvedTasksCount) + "}";
    }
};

inline int Employee::nextEmpCounter = 208;

class Admin : public Employee, public IAuditable {
private:
    std::string clearanceLevel;

public:
    Admin(const std::string& empId,
          const std::string& fullName,
          const std::string& email,
          const std::string& phoneNumber,
          const std::string& clearanceLevel = "City-Wide Operations")
        : Employee(empId, fullName, "Chief Municipal Operations Director",
                   "HQ-00", "City Administration", phoneNumber, email, "2020-01-01", "Active"),
          clearanceLevel(clearanceLevel) {}

    std::string getRole() const override { return "Administrator"; }

    std::string getAuditSignature() const override {
        return "ADMIN_SIG:" + id + ":" + clearanceLevel;
    }

    void displayProfile(std::ostream& os) const override {
        os << "[ADMIN " << id << "] " << fullName << " (" << clearanceLevel << ")";
    }
};

} // namespace CivicFlow

#endif
