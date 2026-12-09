#ifndef CIVICFLOW_DOMAIN_MODELS_HPP
#define CIVICFLOW_DOMAIN_MODELS_HPP

#include <ostream>
#include <sstream>
#include <string>
#include <vector>
#include "Exceptions.hpp"
#include "Interfaces.hpp"

namespace CivicFlow {

inline std::string escapeJson(const std::string& input) {
    std::string out;
    out.reserve(input.size() + 8);
    for (char ch : input) {
        if (ch == '"') out += "\\\"";
        else if (ch == '\\') out += "\\\\";
        else if (ch == '\n') out += "\\n";
        else if (ch == '\r') out += "\\r";
        else out += ch;
    }
    return out;
}

class Department : public ISerializable {
private:
    std::string departmentId;
    std::string departmentName;
    std::string departmentHead;
    std::string contactNumber;
    std::string email;
    std::string officeAddress;
    int totalEmployees = 0;
    std::string description;
    static int nextDeptCounter;

public:
    Department() = default;

    Department(const std::string& deptId,
               const std::string& name,
               const std::string& head,
               const std::string& phone,
               const std::string& mail,
               const std::string& address,
               int employeesCount,
               const std::string& desc)
        : departmentId(deptId.empty() ? generateNextId() : sanitizeField(deptId)),
          departmentName(sanitizeField(name)),
          departmentHead(sanitizeField(head)),
          contactNumber(sanitizeField(phone)),
          email(sanitizeField(mail)),
          officeAddress(sanitizeField(address)),
          totalEmployees(employeesCount),
          description(sanitizeField(desc)) {}

    static std::string generateNextId() {
        ++nextDeptCounter;
        return std::string("DEPT-") + (nextDeptCounter < 10 ? "0" : "") + std::to_string(nextDeptCounter);
    }

    static void syncCounter(int val) {
        if (val > nextDeptCounter) nextDeptCounter = val;
    }

    std::string getId() const { return departmentId; }
    std::string getDepartmentId() const { return departmentId; }
    std::string getDepartmentName() const { return departmentName; }
    std::string getDepartmentHead() const { return departmentHead; }
    int getTotalEmployees() const { return totalEmployees; }

    void setDepartmentName(const std::string& n) { departmentName = sanitizeField(n); }
    void setDepartmentHead(const std::string& h) { departmentHead = sanitizeField(h); }
    void setContactNumber(const std::string& p) { contactNumber = sanitizeField(p); }
    void setEmail(const std::string& e) { email = sanitizeField(e); }
    void setOfficeAddress(const std::string& a) { officeAddress = sanitizeField(a); }
    void setTotalEmployees(int count) { totalEmployees = count; }
    void setDescription(const std::string& d) { description = sanitizeField(d); }

    std::string serialize() const override {
        return sanitizeField(departmentId) + "|" + sanitizeField(departmentName) + "|" +
               sanitizeField(departmentHead) + "|" + sanitizeField(contactNumber) + "|" +
               sanitizeField(email) + "|" + sanitizeField(officeAddress) + "|" +
               std::to_string(totalEmployees) + "|" + sanitizeField(description);
    }

    static Department deserialize(const std::string& line) {
        std::stringstream ss(line);
        std::string f[8];
        for (int i = 0; i < 8; ++i) {
            if (!std::getline(ss, f[i], '|')) {
                if (i == 7) { f[7] = ""; break; }
                throw FileStorageException("Corrupt Department record line.");
            }
        }
        return Department(f[0], f[1], f[2], f[3], f[4], f[5], std::stoi(f[6]), f[7]);
    }

    std::string toJson() const override {
        return "{\"departmentId\":\"" + escapeJson(departmentId) +
               "\",\"departmentName\":\"" + escapeJson(departmentName) +
               "\",\"departmentHead\":\"" + escapeJson(departmentHead) +
               "\",\"contactNumber\":\"" + escapeJson(contactNumber) +
               "\",\"email\":\"" + escapeJson(email) +
               "\",\"officeAddress\":\"" + escapeJson(officeAddress) +
               "\",\"totalEmployees\":" + std::to_string(totalEmployees) +
               ",\"description\":\"" + escapeJson(description) + "\"}";
    }
};

inline int Department::nextDeptCounter = 7;

struct ComplaintTimelineStep {
    std::string step;
    std::string timestamp;
    std::string actor;
    std::string note;
    bool completed = false;
};

class Complaint : public ISerializable {
private:
    std::string complaintId;
    std::string citizenId;
    std::string citizenName;
    std::string title;
    std::string description;
    std::string category;
    std::string location;
    std::string priority;
    std::string submissionDate;
    std::string status;
    std::string departmentId;
    std::string departmentName;
    std::string assignedEmployeeId;
    std::string assignedEmployeeName;
    std::string remarks;
    std::string resolutionDetails;
    std::vector<ComplaintTimelineStep> timeline;
    static int nextComplaintCounter;

    int priorityRank() const {
        if (priority == "Critical") return 4;
        if (priority == "High") return 3;
        if (priority == "Medium") return 2;
        return 1;
    }

public:
    Complaint() = default;

    Complaint(const std::string& cmpId,
              const std::string& citId,
              const std::string& citName,
              const std::string& cmpTitle,
              const std::string& desc,
              const std::string& cat,
              const std::string& loc,
              const std::string& prio,
              const std::string& date,
              const std::string& st = "Pending",
              const std::string& deptId = "",
              const std::string& deptName = "Unassigned",
              const std::string& rem = "Submitted to CivicFlow intake queue.",
              const std::string& resDetails = "",
              const std::string& empId = "",
              const std::string& empName = "")
        : complaintId(cmpId.empty() ? generateNextId() : sanitizeField(cmpId)),
          citizenId(sanitizeField(citId)),
          citizenName(sanitizeField(citName)),
          title(sanitizeField(cmpTitle)),
          description(sanitizeField(desc)),
          category(sanitizeField(cat)),
          location(sanitizeField(loc)),
          priority(sanitizeField(prio)),
          submissionDate(sanitizeField(date)),
          status(sanitizeField(st)),
          departmentId(sanitizeField(deptId)),
          departmentName(sanitizeField(deptName)),
          assignedEmployeeId(sanitizeField(empId)),
          assignedEmployeeName(sanitizeField(empName)),
          remarks(sanitizeField(rem)),
          resolutionDetails(sanitizeField(resDetails)) {
        if (title.empty()) throw ValidationException("Complaint title cannot be empty.");
        initDefaultTimeline();
    }

    static std::string generateNextId() {
        return "CMP-2026-" + std::to_string(++nextComplaintCounter);
    }

    static void syncCounter(int val) {
        if (val > nextComplaintCounter) nextComplaintCounter = val;
    }

    void initDefaultTimeline() {
        timeline = {
            {"Complaint Submitted", submissionDate + " 09:00", citizenName, "Submitted via CivicFlow.", true},
            {"Complaint Reviewed", "", "", "Pending administrative review.", status != "Pending"},
            {"Department Assigned", "", "", "Awaiting department routing.", status == "Assigned" || status == "In Progress" || status == "Resolved"},
            {"Work in Progress", "", "", "Awaiting field crew dispatch.", status == "In Progress" || status == "Resolved"},
            {"Complaint Resolved", "", "", "Pending completion verification.", status == "Resolved"}
        };
    }

    void updateStatus(const std::string& newStatus) {
        updateStatus(newStatus, "Status updated by operator.", "");
    }

    void updateStatus(const std::string& newStatus, const std::string& newRemarks) {
        updateStatus(newStatus, newRemarks, "");
    }

    void updateStatus(const std::string& newStatus,
                      const std::string& newRemarks,
                      const std::string& resolution) {
        status = sanitizeField(newStatus);
        if (!newRemarks.empty()) remarks = sanitizeField(newRemarks);
        if (!resolution.empty()) resolutionDetails = sanitizeField(resolution);
        for (auto& step : timeline) {
            if (status == "Assigned" && (step.step == "Complaint Reviewed" || step.step == "Department Assigned")) {
                step.completed = true;
            } else if (status == "In Progress" && step.step != "Complaint Resolved") {
                step.completed = true;
            } else if (status == "Resolved") {
                step.completed = true;
            }
        }
    }

    void assignDepartment(const std::string& dId,
                          const std::string& dName,
                          const std::string& empId = "",
                          const std::string& empName = "",
                          const std::string& customRemarks = "") {
        departmentId = sanitizeField(dId);
        departmentName = sanitizeField(dName);
        if (!empId.empty()) assignedEmployeeId = sanitizeField(empId);
        if (!empName.empty()) assignedEmployeeName = sanitizeField(empName);
        if (status == "Pending" || status == "Rejected") {
            updateStatus("Assigned", customRemarks.empty() ? ("Assigned to " + departmentName + ".") : customRemarks);
        } else if (!customRemarks.empty()) {
            remarks = sanitizeField(customRemarks);
        }
    }

    std::string getId() const { return complaintId; }
    std::string getComplaintId() const { return complaintId; }
    std::string getCitizenId() const { return citizenId; }
    std::string getCitizenName() const { return citizenName; }
    std::string getTitle() const { return title; }
    std::string getCategory() const { return category; }
    std::string getPriority() const { return priority; }
    std::string getSubmissionDate() const { return submissionDate; }
    std::string getStatus() const { return status; }
    std::string getDepartmentId() const { return departmentId; }
    std::string getDepartmentName() const { return departmentName; }
    std::string getAssignedEmployeeId() const { return assignedEmployeeId; }
    std::string getAssignedEmployeeName() const { return assignedEmployeeName; }
    std::string getRemarks() const { return remarks; }

    bool operator<(const Complaint& other) const {
        if (priorityRank() != other.priorityRank()) {
            return priorityRank() > other.priorityRank();
        }
        return submissionDate > other.submissionDate;
    }

    friend std::ostream& operator<<(std::ostream& os, const Complaint& c) {
        os << c.complaintId << " | " << c.title << " [" << c.priority << "] -> "
           << c.status << " (" << c.departmentName << ")";
        return os;
    }

    std::string serialize() const override {
        return sanitizeField(complaintId) + "|" + sanitizeField(citizenId) + "|" +
               sanitizeField(citizenName) + "|" + sanitizeField(title) + "|" +
               sanitizeField(description) + "|" + sanitizeField(category) + "|" +
               sanitizeField(location) + "|" + sanitizeField(priority) + "|" +
               sanitizeField(submissionDate) + "|" + sanitizeField(status) + "|" +
               sanitizeField(departmentId) + "|" + sanitizeField(departmentName) + "|" +
               sanitizeField(remarks) + "|" + sanitizeField(resolutionDetails) + "|" +
               sanitizeField(assignedEmployeeId) + "|" + sanitizeField(assignedEmployeeName);
    }

    static Complaint deserialize(const std::string& line) {
        std::stringstream ss(line);
        std::string f[16];
        for (int i = 0; i < 16; ++i) {
            if (!std::getline(ss, f[i], '|')) {
                if (i >= 13) break;
                throw FileStorageException("Corrupt Complaint record line.");
            }
        }
        return Complaint(f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8],
                         f[9], f[10], f[11], f[12], f[13], f[14], f[15]);
    }

    std::string toJson() const override {
        return "{\"complaintId\":\"" + escapeJson(complaintId) +
               "\",\"citizenId\":\"" + escapeJson(citizenId) +
               "\",\"citizenName\":\"" + escapeJson(citizenName) +
               "\",\"title\":\"" + escapeJson(title) +
               "\",\"description\":\"" + escapeJson(description) +
               "\",\"category\":\"" + escapeJson(category) +
               "\",\"location\":\"" + escapeJson(location) +
               "\",\"priority\":\"" + escapeJson(priority) +
               "\",\"submissionDate\":\"" + escapeJson(submissionDate) +
               "\",\"status\":\"" + escapeJson(status) +
               "\",\"departmentId\":\"" + escapeJson(departmentId) +
               "\",\"departmentName\":\"" + escapeJson(departmentName) +
               "\",\"assignedEmployeeId\":\"" + escapeJson(assignedEmployeeId) +
               "\",\"assignedEmployeeName\":\"" + escapeJson(assignedEmployeeName) +
               "\",\"remarks\":\"" + escapeJson(remarks) +
               "\",\"resolutionDetails\":\"" + escapeJson(resolutionDetails) + "\"}";
    }
};

inline int Complaint::nextComplaintCounter = 1052;

class ServiceRequest : public ISerializable {
private:
    std::string requestId;
    std::string citizenId;
    std::string citizenName;
    std::string serviceCategory;
    std::string title;
    std::string description;
    std::string location;
    std::string departmentId;
    std::string departmentName;
    std::string requestDate;
    std::string scheduledDate;
    std::string status;
    std::string notes;
    static int nextServiceCounter;

public:
    ServiceRequest() = default;

    ServiceRequest(const std::string& reqId,
                   const std::string& citId,
                   const std::string& citName,
                   const std::string& cat,
                   const std::string& t,
                   const std::string& desc,
                   const std::string& loc,
                   const std::string& deptId,
                   const std::string& deptName,
                   const std::string& date,
                   const std::string& st = "Requested",
                   const std::string& sched = "",
                   const std::string& n = "Service intake created.")
        : requestId(reqId.empty() ? generateNextId() : sanitizeField(reqId)),
          citizenId(sanitizeField(citId)),
          citizenName(sanitizeField(citName)),
          serviceCategory(sanitizeField(cat)),
          title(sanitizeField(t)),
          description(sanitizeField(desc)),
          location(sanitizeField(loc)),
          departmentId(sanitizeField(deptId)),
          departmentName(sanitizeField(deptName)),
          requestDate(sanitizeField(date)),
          scheduledDate(sanitizeField(sched)),
          status(sanitizeField(st)),
          notes(sanitizeField(n)) {}

    static std::string generateNextId() {
        return "SRV-2026-" + std::to_string(++nextServiceCounter);
    }

    static void syncCounter(int val) {
        if (val > nextServiceCounter) nextServiceCounter = val;
    }

    std::string getId() const { return requestId; }
    std::string getStatus() const { return status; }
    void setStatus(const std::string& s) { status = sanitizeField(s); }
    void setDepartment(const std::string& dId, const std::string& dName) {
        departmentId = sanitizeField(dId);
        departmentName = sanitizeField(dName);
    }
    void setScheduledDate(const std::string& sd) { scheduledDate = sanitizeField(sd); }
    void setNotes(const std::string& n) { notes = sanitizeField(n); }

    std::string serialize() const override {
        return sanitizeField(requestId) + "|" + sanitizeField(citizenId) + "|" +
               sanitizeField(citizenName) + "|" + sanitizeField(serviceCategory) + "|" +
               sanitizeField(title) + "|" + sanitizeField(description) + "|" +
               sanitizeField(location) + "|" + sanitizeField(departmentId) + "|" +
               sanitizeField(departmentName) + "|" + sanitizeField(requestDate) + "|" +
               sanitizeField(status) + "|" + sanitizeField(scheduledDate) + "|" +
               sanitizeField(notes);
    }

    static ServiceRequest deserialize(const std::string& line) {
        std::stringstream ss(line);
        std::string f[13];
        for (int i = 0; i < 13; ++i) {
            if (!std::getline(ss, f[i], '|')) {
                if (i >= 11) break;
                throw FileStorageException("Corrupt ServiceRequest record line.");
            }
        }
        return ServiceRequest(f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], f[10], f[11], f[12]);
    }

    std::string toJson() const override {
        return "{\"requestId\":\"" + escapeJson(requestId) +
               "\",\"citizenId\":\"" + escapeJson(citizenId) +
               "\",\"citizenName\":\"" + escapeJson(citizenName) +
               "\",\"serviceCategory\":\"" + escapeJson(serviceCategory) +
               "\",\"title\":\"" + escapeJson(title) +
               "\",\"description\":\"" + escapeJson(description) +
               "\",\"location\":\"" + escapeJson(location) +
               "\",\"departmentId\":\"" + escapeJson(departmentId) +
               "\",\"departmentName\":\"" + escapeJson(departmentName) +
               "\",\"requestDate\":\"" + escapeJson(requestDate) +
               "\",\"scheduledDate\":\"" + escapeJson(scheduledDate) +
               "\",\"status\":\"" + escapeJson(status) +
               "\",\"notes\":\"" + escapeJson(notes) + "\"}";
    }
};

inline int ServiceRequest::nextServiceCounter = 306;

struct Notification {
    std::string id;
    std::string title;
    std::string message;
    std::string timestamp;
    bool read = false;
};

} // namespace CivicFlow

#endif
