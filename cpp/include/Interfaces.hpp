#ifndef CIVICFLOW_INTERFACES_HPP
#define CIVICFLOW_INTERFACES_HPP

#include <ostream>
#include <string>

namespace CivicFlow {

inline std::string sanitizeField(const std::string& input) {
    std::string out;
    out.reserve(input.size());
    for (char ch : input) {
        if (ch == '|') out += '/';
        else if (ch == '\n' || ch == '\r') out += ' ';
        else out += ch;
    }
    return out;
}

class ISerializable {
public:
    virtual ~ISerializable() = default;
    virtual std::string serialize() const = 0;
    virtual std::string toJson() const = 0;
};

class IAuditable {
public:
    virtual ~IAuditable() = default;
    virtual std::string getAuditSignature() const = 0;
};

} // namespace CivicFlow

#endif
