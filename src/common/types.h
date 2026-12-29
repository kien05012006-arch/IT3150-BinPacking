#pragma once

#include "constants.h"
#include <cstdint>
#include <string>
#include <vector>

struct Order {
    int w, p, id;
};

struct Truck {
    int lq, uq, c, id;
};

// Các biến trạng thái gốc dùng chung cho cả 6 subtask (giữ nguyên tên như code bạn viết)
extern int n, k, ans, best, cur;
extern int w[N], p[N], lq[K], uq[K], c[K];
extern int load[K], assign[N], save[N], trPrice[K];
extern Order ord[N];
extern Truck tr[K];

// Biến thống kê phụ trợ cho benchmark & giao diện
extern int64_t nodes_visited, pruned_lq, pruned_ub;
extern int init_ans, ls_rounds;
extern bool timed_out;
extern double cur_timeout_ms;
extern std::string source_name;

// 2 hàm gốc dùng chung cho cả 6 subtask
void check_ans();
void print_ans();
void reset_order_truck_arrays();

// Struct kết quả đóng gói cho CLI / JSON / Giao diện Streamlit
struct TruckReport {
    int id = 0, lq = 0, uq = 0, c = 0;
    int load = 0, revenue = 0, net_profit = 0;
    bool active = false, valid = true;
    std::vector<int> orders;
};

struct SolveResult {
    std::string algo_id, algo_name;
    std::string status = "OK", message;
    int benefit = 0, total_revenue = 0, total_truck_cost = 0;
    int served_orders = 0, trucks_used = 0;
    double time_ms = 0.0;
    bool feasible = true, is_timeout = false;
    int64_t nodes_visited = 0, pruned_lq = 0, pruned_ub = 0;
    int initial_benefit = 0, ls_iterations = 0;
    std::vector<int> assign_out;
    std::vector<TruckReport> trucks;
};
