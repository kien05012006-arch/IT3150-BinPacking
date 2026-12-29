CXX      := g++
CXXFLAGS := -std=c++17 -O2 -Wall -Wextra -Wpedantic

TARGET   := build/solver
SRCS     := \
	src/main.cpp \
	src/common/types.cpp \
	src/common/io.cpp \
	src/common/verify.cpp \
	src/solvers/registry.cpp \
	src/solvers/sub1_backtrack.cpp \
	src/solvers/sub2_bnb.cpp \
	src/solvers/sub3_dp_bitmask.cpp \
	src/solvers/sub4_greedy.cpp \
	src/solvers/sub5_seq_knapsack.cpp \
	src/solvers/sub6_local_search.cpp

OBJS     := $(patsubst src/%.cpp,build/obj/%.o,$(SRCS))

.PHONY: all clean test

all: $(TARGET)

$(TARGET): $(OBJS)
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) -o $@ $(OBJS)

build/obj/%.o: src/%.cpp
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) -c $< -o $@

clean:
	rm -rf build

test: $(TARGET)
	./$(TARGET) --algo all --input data/01_small/small_01_5x2_basic.inp
