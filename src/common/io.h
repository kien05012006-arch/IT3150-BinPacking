#pragma once

#include "types.h"
#include <iostream>
#include <string>
#include <vector>

// Đọc dữ liệu vào các mảng gốc (n, k, w, p, lq, uq, c, ord, tr)
// Tự động hỗ trợ cả định dạng 3 cột (LQ UQ c) và 2 cột Hard (LQ UQ -> c = 0)
bool readInstance(std::istream& in, std::string& err);
bool loadInstanceFromFile(const std::string& filepath, std::string& err);

// Xuất kết quả theo 3 định dạng: chuẩn HUSTack, bảng đẹp terminal, và JSON cho UI/Benchmark
void printHustackOutput(const SolveResult& res, std::ostream& out);
void printPrettyResult(const SolveResult& res, std::ostream& out);
std::string resultToJson(const SolveResult& res, bool include_instance = true);
std::string multiResultsToJson(const std::vector<SolveResult>& results);
