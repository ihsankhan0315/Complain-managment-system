#ifndef CIVICFLOW_FILE_MANAGER_HPP
#define CIVICFLOW_FILE_MANAGER_HPP

#include <fstream>
#include <string>
#include <vector>
#include "Exceptions.hpp"

namespace CivicFlow {

// Object Streams & File Serialization/Deserialization manager
class FileManager {
public:
    template <typename T>
    static void saveToFile(const std::string& filePath, const std::vector<T>& records) {
        std::ofstream out(filePath, std::ios::trunc);
        if (!out.is_open()) {
            throw FileStorageException("Unable to open file for writing: " + filePath);
        }
        for (const auto& rec : records) {
            out << rec.serialize() << "\n";
        }
        out.close();
    }

    template <typename T>
    static std::vector<T> loadFromFile(const std::string& filePath) {
        std::vector<T> result;
        std::ifstream in(filePath);
        if (!in.is_open()) {
            return result; // First-run: file does not exist yet
        }
        std::string line;
        while (std::getline(in, line)) {
            if (line.empty()) continue;
            result.push_back(T::deserialize(line));
        }
        in.close();
        return result;
    }
};

} // namespace CivicFlow

#endif
