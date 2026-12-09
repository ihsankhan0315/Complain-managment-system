#ifndef CIVICFLOW_EXCEPTIONS_HPP
#define CIVICFLOW_EXCEPTIONS_HPP

#include <stdexcept>
#include <string>

namespace CivicFlow {

class CivicFlowException : public std::runtime_error {
protected:
    std::string errorCode;
public:
    CivicFlowException(const std::string& code, const std::string& message)
        : std::runtime_error(message), errorCode(code) {}

    virtual ~CivicFlowException() noexcept = default;

    std::string getErrorCode() const { return errorCode; }
};

class ValidationException : public CivicFlowException {
public:
    explicit ValidationException(const std::string& message)
        : CivicFlowException("VALIDATION_ERROR", message) {}
};

class NotFoundException : public CivicFlowException {
public:
    explicit NotFoundException(const std::string& message)
        : CivicFlowException("NOT_FOUND", message) {}
};

class FileStorageException : public CivicFlowException {
public:
    explicit FileStorageException(const std::string& message)
        : CivicFlowException("FILE_IO_ERROR", message) {}
};

} // namespace CivicFlow

#endif
