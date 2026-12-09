#include <iostream>
#include <memory>
#include <string>
#include <vector>
#include "../include/Managers.hpp"

using namespace CivicFlow;

template <typename T>
std::string vectorToJsonArray(const std::vector<T>& items) {
    std::string json = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) json += ",";
        json += items[i].toJson();
    }
    json += "]";
    return json;
}

std::string getArg(int argc, char* argv[], int idx, const std::string& fallback = "") {
    return (idx < argc) ? std::string(argv[idx]) : fallback;
}

void runInteractiveDemo(CivicFlowSystem& sys) {
    std::cout << "====================================================\n";
    std::cout << "  CivicFlow - C++17 Smart City OOP Core Engine\n";
    std::cout << "====================================================\n";
    std::cout << ReportManager::buildSummaryJson(
                     sys.citizens(), sys.complaints(), sys.departments(), sys.staff(), sys.services())
              << "\n";
}

int main(int argc, char* argv[]) {
    try {
        CivicFlowSystem sys("cpp/data");

        if (argc < 2) {
            runInteractiveDemo(sys);
            return 0;
        }

        std::string mode = argv[1];
        if (mode != "--json" || argc < 3) {
            std::cerr << "{\"error\":\"Usage: civicflow_engine --json <command> [args...]\"}\n";
            return 1;
        }

        std::string cmd = argv[2];

        if (cmd == "summary") {
            std::cout << ReportManager::buildSummaryJson(
                sys.citizens(), sys.complaints(), sys.departments(), sys.staff(), sys.services()) << "\n";
        } else if (cmd == "citizens") {
            std::cout << vectorToJsonArray(sys.citizens().listAll()) << "\n";
        } else if (cmd == "departments") {
            std::cout << vectorToJsonArray(sys.departments().listAll()) << "\n";
        } else if (cmd == "staff") {
            std::cout << vectorToJsonArray(sys.staff().listAll()) << "\n";
        } else if (cmd == "complaints") {
            std::cout << vectorToJsonArray(sys.complaints().listAll()) << "\n";
        } else if (cmd == "services") {
            std::cout << vectorToJsonArray(sys.services().listAll()) << "\n";
        } else if (cmd == "add-citizen") {
            Citizen c(
                getArg(argc, argv, 3),
                getArg(argc, argv, 4),
                getArg(argc, argv, 5),
                getArg(argc, argv, 6),
                getArg(argc, argv, 7),
                getArg(argc, argv, 8),
                getArg(argc, argv, 9, "2026-12-09"));
            sys.citizens().addCitizen(c);
            sys.saveAll();
            std::cout << c.toJson() << "\n";
        } else if (cmd == "update-citizen") {
            std::string cid = getArg(argc, argv, 3);
            auto& c = sys.citizens().getCitizen(cid);
            std::string name = getArg(argc, argv, 4);
            std::string mail = getArg(argc, argv, 5);
            std::string phone = getArg(argc, argv, 6);
            std::string addr = getArg(argc, argv, 7);
            std::string city = getArg(argc, argv, 8);
            std::string regDate = getArg(argc, argv, 9);
            if (!name.empty()) c.setFullName(name);
            if (!mail.empty()) c.setEmail(mail);
            if (!phone.empty()) c.setPhoneNumber(phone);
            if (!addr.empty()) c.setResidentialAddress(addr);
            if (!city.empty()) c.setCity(city);
            if (!regDate.empty()) c.setRegistrationDate(regDate);
            sys.saveAll();
            std::cout << c.toJson() << "\n";
        } else if (cmd == "delete-citizen") {
            std::string cid = getArg(argc, argv, 3);
            sys.citizens().removeCitizen(cid);
            sys.saveAll();
            std::cout << "{\"deleted\":\"" << escapeJson(cid) << "\"}\n";
        } else if (cmd == "add-department") {
            Department d(
                getArg(argc, argv, 3),
                getArg(argc, argv, 4),
                getArg(argc, argv, 5),
                getArg(argc, argv, 6),
                getArg(argc, argv, 7),
                getArg(argc, argv, 8),
                std::stoi(getArg(argc, argv, 9, "10")),
                getArg(argc, argv, 10));
            sys.departments().addDepartment(d);
            sys.saveAll();
            std::cout << d.toJson() << "\n";
        } else if (cmd == "update-department") {
            std::string did = getArg(argc, argv, 3);
            auto& d = sys.departments().getDepartment(did);
            std::string name = getArg(argc, argv, 4);
            std::string head = getArg(argc, argv, 5);
            std::string phone = getArg(argc, argv, 6);
            std::string mail = getArg(argc, argv, 7);
            std::string addr = getArg(argc, argv, 8);
            std::string empStr = getArg(argc, argv, 9);
            std::string desc = getArg(argc, argv, 10);
            if (!name.empty()) d.setDepartmentName(name);
            if (!head.empty()) d.setDepartmentHead(head);
            if (!phone.empty()) d.setContactNumber(phone);
            if (!mail.empty()) d.setEmail(mail);
            if (!addr.empty()) d.setOfficeAddress(addr);
            if (!empStr.empty()) d.setTotalEmployees(std::stoi(empStr));
            if (!desc.empty()) d.setDescription(desc);
            sys.saveAll();
            std::cout << d.toJson() << "\n";
        } else if (cmd == "delete-department") {
            std::string did = getArg(argc, argv, 3);
            sys.departments().removeDepartment(did);
            sys.saveAll();
            std::cout << "{\"deleted\":\"" << escapeJson(did) << "\"}\n";
        } else if (cmd == "add-employee") {
            std::string deptId = getArg(argc, argv, 6);
            std::string deptName = sys.departments().getDepartment(deptId).getDepartmentName();
            Employee e(
                getArg(argc, argv, 3),
                getArg(argc, argv, 4),
                getArg(argc, argv, 5),
                deptId,
                deptName,
                getArg(argc, argv, 7),
                getArg(argc, argv, 8),
                getArg(argc, argv, 9, "2026-12-09"),
                getArg(argc, argv, 10, "Active"));
            sys.staff().addEmployee(e);
            sys.saveAll();
            std::cout << e.toJson() << "\n";
        } else if (cmd == "update-employee") {
            std::string eid = getArg(argc, argv, 3);
            auto& e = sys.staff().getEmployee(eid);
            std::string name = getArg(argc, argv, 4);
            std::string desig = getArg(argc, argv, 5);
            std::string deptId = getArg(argc, argv, 6);
            std::string phone = getArg(argc, argv, 7);
            std::string mail = getArg(argc, argv, 8);
            std::string joinDate = getArg(argc, argv, 9);
            std::string status = getArg(argc, argv, 10);
            if (!name.empty()) e.setFullName(name);
            if (!desig.empty()) e.setDesignation(desig);
            if (!deptId.empty()) {
                std::string deptName = sys.departments().getDepartment(deptId).getDepartmentName();
                e.setDepartment(deptId, deptName);
            }
            if (!phone.empty()) e.setPhoneNumber(phone);
            if (!mail.empty()) e.setEmail(mail);
            if (!joinDate.empty()) e.setJoiningDate(joinDate);
            if (!status.empty()) e.setEmploymentStatus(status);
            sys.saveAll();
            std::cout << e.toJson() << "\n";
        } else if (cmd == "assign-employee-task") {
            std::string eid = getArg(argc, argv, 3);
            auto& e = sys.staff().getEmployee(eid);
            e.incrementAssigned();
            sys.saveAll();
            std::cout << e.toJson() << "\n";
        } else if (cmd == "delete-employee") {
            std::string eid = getArg(argc, argv, 3);
            sys.staff().removeEmployee(eid);
            sys.saveAll();
            std::cout << "{\"deleted\":\"" << escapeJson(eid) << "\"}\n";
        } else if (cmd == "add-complaint") {
            Complaint cmp(
                getArg(argc, argv, 3),
                getArg(argc, argv, 4),
                getArg(argc, argv, 5),
                getArg(argc, argv, 6),
                getArg(argc, argv, 7),
                getArg(argc, argv, 8),
                getArg(argc, argv, 9),
                getArg(argc, argv, 10, "Medium"),
                getArg(argc, argv, 11, "2026-12-09"));
            sys.complaints().registerComplaint(cmp);
            sys.saveAll();
            std::cout << cmp.toJson() << "\n";
        } else if (cmd == "assign-complaint") {
            std::string cmpId = getArg(argc, argv, 3);
            std::string deptId = getArg(argc, argv, 4);
            std::string empId = getArg(argc, argv, 5);
            std::string remarks = getArg(argc, argv, 6);
            auto& dept = sys.departments().getDepartment(deptId);
            auto& cmp = sys.complaints().getComplaint(cmpId);
            std::string empName = "";
            if (!empId.empty()) {
                auto& emp = sys.staff().getEmployee(empId);
                emp.incrementAssigned();
                empName = emp.getFullName();
            }
            cmp.assignDepartment(deptId, dept.getDepartmentName(), empId, empName, remarks);
            sys.saveAll();
            std::cout << cmp.toJson() << "\n";
        } else if (cmd == "update-complaint-status") {
            std::string cmpId = getArg(argc, argv, 3);
            std::string status = getArg(argc, argv, 4);
            std::string remarks = getArg(argc, argv, 5);
            std::string resolution = getArg(argc, argv, 6);
            auto& cmp = sys.complaints().getComplaint(cmpId);
            cmp.updateStatus(status, remarks, resolution);
            if (status == "Resolved" && !cmp.getAssignedEmployeeId().empty()) {
                try {
                    sys.staff().getEmployee(cmp.getAssignedEmployeeId()).incrementResolved();
                } catch (...) {}
            }
            sys.saveAll();
            std::cout << cmp.toJson() << "\n";
        } else if (cmd == "delete-complaint") {
            std::string cmpId = getArg(argc, argv, 3);
            sys.complaints().removeComplaint(cmpId);
            sys.saveAll();
            std::cout << "{\"deleted\":\"" << escapeJson(cmpId) << "\"}\n";
        } else if (cmd == "add-service") {
            std::string deptId = getArg(argc, argv, 8, "DEPT-07");
            std::string deptName = sys.departments().getDepartment(deptId).getDepartmentName();
            ServiceRequest s(
                getArg(argc, argv, 3),
                getArg(argc, argv, 4),
                getArg(argc, argv, 5),
                getArg(argc, argv, 6),
                getArg(argc, argv, 7),
                getArg(argc, argv, 9),
                getArg(argc, argv, 10),
                deptId,
                deptName,
                getArg(argc, argv, 11, "2026-12-09"),
                "Requested",
                "",
                getArg(argc, argv, 12, "Service intake created."));
            sys.services().addRequest(s);
            sys.saveAll();
            std::cout << s.toJson() << "\n";
        } else if (cmd == "update-service") {
            std::string sid = getArg(argc, argv, 3);
            auto& s = sys.services().getRequest(sid);
            std::string status = getArg(argc, argv, 4);
            std::string deptId = getArg(argc, argv, 5);
            std::string sched = getArg(argc, argv, 6);
            std::string notes = getArg(argc, argv, 7);
            if (!status.empty()) s.setStatus(status);
            if (!deptId.empty()) {
                std::string deptName = sys.departments().getDepartment(deptId).getDepartmentName();
                s.setDepartment(deptId, deptName);
            }
            if (!sched.empty()) s.setScheduledDate(sched);
            if (!notes.empty()) s.setNotes(notes);
            sys.saveAll();
            std::cout << s.toJson() << "\n";
        } else if (cmd == "delete-service") {
            std::string sid = getArg(argc, argv, 3);
            sys.services().removeRequest(sid);
            sys.saveAll();
            std::cout << "{\"deleted\":\"" << escapeJson(sid) << "\"}\n";
        } else {
            std::cerr << "{\"error\":\"Unknown C++ engine command: " << escapeJson(cmd) << "\"}\n";
            return 1;
        }
    } catch (const CivicFlowException& ex) {
        std::cerr << "{\"errorCode\":\"" << escapeJson(ex.getErrorCode())
                  << "\",\"error\":\"" << escapeJson(ex.what()) << "\"}\n";
        return 1;
    } catch (const std::exception& ex) {
        std::cerr << "{\"error\":\"" << escapeJson(ex.what()) << "\"}\n";
        return 1;
    }

    return 0;
}
