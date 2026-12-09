CXX = g++
CXXFLAGS = -std=c++17 -O2 -Wall -Wextra -Iinclude

TARGET = civicflow_engine
SRC = src/main.cpp

all: $(TARGET)

$(TARGET): $(SRC) include/*.hpp
	$(CXX) $(CXXFLAGS) $(SRC) -o $(TARGET)

clean:
	rm -f $(TARGET)
