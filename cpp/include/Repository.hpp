#ifndef CIVICFLOW_REPOSITORY_HPP
#define CIVICFLOW_REPOSITORY_HPP

#include <algorithm>
#include <map>
#include <string>
#include <vector>
#include "Exceptions.hpp"

namespace CivicFlow {

// Function Template demonstrating generic filtering with STL vector & predicate
template <typename T, typename Predicate>
std::vector<T> filterRecords(const std::vector<T>& items, Predicate pred) {
    std::vector<T> result;
    for (const auto& item : items) {
        if (pred(item)) {
            result.push_back(item);
        }
    }
    return result;
}

// Class Template demonstrating generic CRUD storage using STL vector + map index
template <typename T>
class Repository {
private:
    std::vector<T> records;
    std::map<std::string, size_t> idIndex;

    void rebuildIndex() {
        idIndex.clear();
        for (size_t i = 0; i < records.size(); ++i) {
            idIndex[records[i].getId()] = i;
        }
    }

public:
    void add(const T& item) {
        if (idIndex.find(item.getId()) != idIndex.end()) {
            throw ValidationException("Duplicate record ID: " + item.getId());
        }
        idIndex[item.getId()] = records.size();
        records.push_back(item);
    }

    T& getById(const std::string& id) {
        auto it = idIndex.find(id);
        if (it == idIndex.end()) {
            throw NotFoundException("Record not found with ID: " + id);
        }
        return records[it->second];
    }

    const T& getById(const std::string& id) const {
        auto it = idIndex.find(id);
        if (it == idIndex.end()) {
            throw NotFoundException("Record not found with ID: " + id);
        }
        return records[it->second];
    }

    bool exists(const std::string& id) const {
        return idIndex.find(id) != idIndex.end();
    }

    void removeById(const std::string& id) {
        auto it = std::find_if(records.begin(), records.end(),
                               [&id](const T& r) { return r.getId() == id; });
        if (it == records.end()) {
            throw NotFoundException("Cannot delete missing ID: " + id);
        }
        records.erase(it);
        rebuildIndex();
    }

    void clear() {
        records.clear();
        idIndex.clear();
    }

    std::vector<T>& all() { return records; }
    const std::vector<T>& all() const { return records; }
    size_t size() const { return records.size(); }
};

} // namespace CivicFlow

#endif
