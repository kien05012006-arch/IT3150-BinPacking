#pragma once

#include "../common/types.h"
#include <string>
#include <vector>

// Các hàm giải chính của 6 Subtask (giữ nguyên tên như bài gốc)
void solve1();
void solve2();
void solve3();
void solve4();
void solve5();
void solve6();

// Các hàm nội bộ được Sub 6 gọi lại từ Sub 4 và Sub 5
void runGreedy(int orderMode, int truckMode);
int packOneTruck(int j);
void runSeqKnapsack(int truckMode);

// Thông tin mô tả thuật toán & bộ điều phối cho CLI / Benchmark / UI
struct AlgoMeta {
    std::string id;
    std::string name;
    std::string type;
    std::string complexity;
    int max_n;
    int max_k;
};

std::vector<AlgoMeta> getAvailableAlgorithms();
SolveResult runAlgorithmById(const std::string& algo_id, double timeout_ms = TIMEOUT_MS);
