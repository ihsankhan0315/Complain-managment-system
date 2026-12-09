#ifndef CIVICFLOW_MANAGERS_HPP
#define CIVICFLOW_MANAGERS_HPP

#include <algorithm>
#include <filesystem>
#include <list>
#include <string>
#include <vector>
#include "Citizen.hpp"
#include "DomainModels.hpp"
#include "Employee.hpp"
#include "FileManager.hpp"
#include "Repository.hpp"

namespace CivicFlow {

class CitizenManager {
private:
    Repository<Citizen> repo;
public:
    void addCitizen(const Citizen& c) { repo.add(c); }
    Citizen& getCitizen(const std::string& id) { return repo.getById(id); }
    void removeCitizen(const std::string& id) { repo.removeById(id); }
    const std::vector<Citizen>& listAll() const { return repo.all(); }
    std::vector<Citizen>& mutableAll() { return repo.all(); }
    size_t count() const { return repo.size(); }
    void clear() { repo.clear(); }
};

class DepartmentManager {
private:
    Repository<Department> repo;
public:
    void addDepartment(const Department& d) { repo.add(d); }
    Department& getDepartment(const std::string& id) { return repo.getById(id); }
    void removeDepartment(const std::string& id) { repo.removeById(id); }
    const std::vector<Department>& listAll() const { return repo.all(); }
    std::vector<Department>& mutableAll() { return repo.all(); }
    size_t count() const { return repo.size(); }
    void clear() { repo.clear(); }
};

class StaffManager {
private:
    Repository<Employee> repo;
public:
    void addEmployee(const Employee& e) { repo.add(e); }
    Employee& getEmployee(const std::string& id) { return repo.getById(id); }
    void removeEmployee(const std::string& id) { repo.removeById(id); }
    const std::vector<Employee>& listAll() const { return repo.all(); }
    std::vector<Employee>& mutableAll() { return repo.all(); }
    size_t count() const { return repo.size(); }
    void clear() { repo.clear(); }
};

class ComplaintManager {
private:
    Repository<Complaint> repo;
public:
    void registerComplaint(const Complaint& c) { repo.add(c); }
    Complaint& getComplaint(const std::string& id) { return repo.getById(id); }
    void removeComplaint(const std::string& id) { repo.removeById(id); }
    const std::vector<Complaint>& listAll() const { return repo.all(); }
    std::vector<Complaint>& mutableAll() { return repo.all(); }
    size_t count() const { return repo.size(); }
    void clear() { repo.clear(); }

    size_t countByStatus(const std::string& status) const {
        const auto& all = repo.all();
        return static_cast<size_t>(
            std::count_if(all.begin(), all.end(),
                          [&status](const Complaint& c) { return c.getStatus() == status; })
        );
    }

    std::vector<Complaint> sortedByPriority() const {
        std::vector<Complaint> copy = repo.all();
        std::sort(copy.begin(), copy.end());
        return copy;
    }
};

class ServiceManager {
private:
    Repository<ServiceRequest> repo;
public:
    void addRequest(const ServiceRequest& s) { repo.add(s); }
    ServiceRequest& getRequest(const std::string& id) { return repo.getById(id); }
    void removeRequest(const std::string& id) { repo.removeById(id); }
    const std::vector<ServiceRequest>& listAll() const { return repo.all(); }
    std::vector<ServiceRequest>& mutableAll() { return repo.all(); }
    size_t count() const { return repo.size(); }
    void clear() { repo.clear(); }
};

class ReportManager {
public:
    static std::string buildSummaryJson(const CitizenManager& citizens,
                                        const ComplaintManager& complaints,
                                        const DepartmentManager& departments,
                                        const StaffManager& staff,
                                        const ServiceManager& services) {
        size_t pending = complaints.countByStatus("Pending");
        size_t assigned = complaints.countByStatus("Assigned");
        size_t inProg = complaints.countByStatus("In Progress");
        size_t resolved = complaints.countByStatus("Resolved");
        size_t rejected = complaints.countByStatus("Rejected");

        return "{\"engine\":\"CivicFlow C++17 OOP Core\","
               "\"totalCitizens\":" + std::to_string(citizens.count()) + ","
               "\"totalComplaints\":" + std::to_string(complaints.count()) + ","
               "\"pendingComplaints\":" + std::to_string(pending) + ","
               "\"assignedComplaints\":" + std::to_string(assigned) + ","
               "\"inProgressComplaints\":" + std::to_string(inProg) + ","
               "\"resolvedComplaints\":" + std::to_string(resolved) + ","
               "\"rejectedComplaints\":" + std::to_string(rejected) + ","
               "\"totalDepartments\":" + std::to_string(departments.count()) + ","
               "\"totalStaff\":" + std::to_string(staff.count()) + ","
               "\"totalServiceRequests\":" + std::to_string(services.count()) + "}";
    }
};

class CivicFlowSystem {
private:
    std::string dataDir;
    CitizenManager citizenMgr;
    DepartmentManager deptMgr;
    StaffManager staffMgr;
    ComplaintManager complaintMgr;
    ServiceManager serviceMgr;
    std::list<Notification> notificationQueue;

    static int extractNumber(const std::string& id) {
        std::string digits;
        size_t dash = id.rfind('-');
        std::string tail = (dash == std::string::npos) ? id : id.substr(dash + 1);
        for (char ch : tail) {
            if (ch >= '0' && ch <= '9') digits += ch;
        }
        return digits.empty() ? 0 : std::stoi(digits);
    }

public:
    explicit CivicFlowSystem(const std::string& dir = "cpp/data") : dataDir(dir) {
        std::filesystem::create_directories(dataDir);
        loadOrSeed();
    }

    CitizenManager& citizens() { return citizenMgr; }
    DepartmentManager& departments() { return deptMgr; }
    StaffManager& staff() { return staffMgr; }
    ComplaintManager& complaints() { return complaintMgr; }
    ServiceManager& services() { return serviceMgr; }
    std::list<Notification>& notifications() { return notificationQueue; }

    void saveAll() const {
        FileManager::saveToFile(dataDir + "/citizens.dat", citizenMgr.listAll());
        FileManager::saveToFile(dataDir + "/departments.dat", deptMgr.listAll());
        FileManager::saveToFile(dataDir + "/employees.dat", staffMgr.listAll());
        FileManager::saveToFile(dataDir + "/complaints.dat", complaintMgr.listAll());
        FileManager::saveToFile(dataDir + "/services.dat", serviceMgr.listAll());
    }

    void loadOrSeed() {
        auto cList = FileManager::loadFromFile<Citizen>(dataDir + "/citizens.dat");
        auto dList = FileManager::loadFromFile<Department>(dataDir + "/departments.dat");
        auto eList = FileManager::loadFromFile<Employee>(dataDir + "/employees.dat");
        auto cmpList = FileManager::loadFromFile<Complaint>(dataDir + "/complaints.dat");
        auto srvList = FileManager::loadFromFile<ServiceRequest>(dataDir + "/services.dat");

        if (dList.empty() && cList.empty() && cmpList.empty()) {
            seedBaselineDepartments();
            saveAll();
            return;
        }

        for (const auto& d : dList) {
            deptMgr.addDepartment(d);
            Department::syncCounter(extractNumber(d.getId()));
        }
        for (const auto& c : cList) {
            citizenMgr.addCitizen(c);
            Citizen::syncCounter(extractNumber(c.getId()));
        }
        for (const auto& e : eList) {
            staffMgr.addEmployee(e);
            Employee::syncCounter(extractNumber(e.getId()));
        }
        for (const auto& cmp : cmpList) {
            complaintMgr.registerComplaint(cmp);
            Complaint::syncCounter(extractNumber(cmp.getId()));
        }
        for (const auto& s : srvList) {
            serviceMgr.addRequest(s);
            ServiceRequest::syncCounter(extractNumber(s.getId()));
        }
    }

    void seedBaselineDepartments() {
        // Seed the 7 municipal departments as baseline city structure
        deptMgr.addDepartment(Department("DEPT-01", "Road Maintenance Department", "Elena Vance", "+1 (555) 301-1100", "roads@civicflow.gov", "140 Civic Works Way, Sector 2", 24, "Asphalt resurfacing, pothole remediation, lane markings, and sidewalk repair."));
        deptMgr.addDepartment(Department("DEPT-02", "Water Supply Department", "Dr. Tariq Mahmood", "+1 (555) 301-1200", "water@civicflow.gov", "88 Reservoir Parkway, Sector 1", 18, "Potable water distribution, main pipe leak repairs, and hydrant inspections."));
        deptMgr.addDepartment(Department("DEPT-03", "Electricity Department", "Nadia Kowalski", "+1 (555) 301-1300", "power@civicflow.gov", "412 Grid Substation Rd, Sector 4", 21, "Distribution transformers, traffic signal power, and municipal grid recovery."));
        deptMgr.addDepartment(Department("DEPT-04", "Sanitation Department", "Samuel Okafor", "+1 (555) 301-1400", "sanitation@civicflow.gov", "205 Municipal Depot Ave, Sector 3", 29, "Storm drain clearing, sewer main flushing, and public hygiene enforcement."));
        deptMgr.addDepartment(Department("DEPT-05", "Waste Management Department", "Hannah Lindqvist", "+1 (555) 301-1500", "waste@civicflow.gov", "620 Green Recovery Blvd, Sector 6", 32, "Residential curbside collection, recycling stations, and bulk waste pickup."));
        deptMgr.addDepartment(Department("DEPT-06", "Streetlight Maintenance Department", "David Chen", "+1 (555) 301-1600", "lighting@civicflow.gov", "74 Civic Lumen Plaza, Sector 2", 14, "Smart LED street luminaires, crosswalk beacons, and park lighting."));
        deptMgr.addDepartment(Department("DEPT-07", "Public Infrastructure Department", "Rebecca Sterling", "+1 (555) 301-1700", "infrastructure@civicflow.gov", "10 City Hall Annex, Downtown", 19, "Structural repairs on bridges, parks, bus shelters, and civic buildings."));
    }
};

} // namespace CivicFlow

#endif
