#include "solver.h"
#include "../common/verify.h"
#include <chrono>

using namespace std;

vector<AlgoMeta> getAvailableAlgorithms() {
    return {
        {"sub1", "Basic Backtracking", "Exact", "O(K * (K+1)^N)", SUB1_N, EXACT_K},
        {"sub2", "Branch & Bound (Fractional Knapsack UB)", "Exact", "Branch & Bound", EXACT_N, EXACT_K},
        {"sub3", "DP Bitmask (Subset DP)", "Exact", "O(K * 3^N)", EXACT_N, EXACT_K},
        {"sub4", "Multi-Strategy Greedy + LQ Repair", "Heuristic", "O(N * K)", N - 1, K - 1},
        {"sub5", "Sequential 0/1 Knapsack DP", "Heuristic", "O(K * N * max UQ)", N - 1, K - 1},
        {"sub6", "Local Search (Add/Replace + Knapsack Repack)", "Heuristic", "LS + DP Repack", N - 1, K - 1},
    };
}

SolveResult runAlgorithmById(const string& algo_id, double timeout_ms) {
    SolveResult res;
    res.algo_id = algo_id;

    // Reset thứ tự ord[], tr[] và các biến đếm trước mỗi lần chạy
    reset_order_truck_arrays();
    nodes_visited = pruned_lq = pruned_ub = 0;
    init_ans = ls_rounds = 0;
    timed_out = false;
    cur_timeout_ms = timeout_ms;

    auto setSkip = [&](const string& name, int maxN, int maxK) {
        res.algo_name = name;
        res.status = "SKIPPED";
        res.feasible = true;
        res.message = "Vuot gioi han an toan (N <= " + to_string(maxN)
                    + ", K <= " + to_string(maxK) + ").";
    };

    auto t0 = chrono::steady_clock::now();

    if (algo_id == "sub1") {
        res.algo_name = "Basic Backtracking";
        if (n > SUB1_N || k > EXACT_K) { setSkip(res.algo_name, SUB1_N, EXACT_K); return res; }
        solve1();
    } else if (algo_id == "sub2") {
        res.algo_name = "Branch & Bound (Fractional Knapsack UB)";
        if (n > EXACT_N || k > EXACT_K) { setSkip(res.algo_name, EXACT_N, EXACT_K); return res; }
        solve2();
    } else if (algo_id == "sub3") {
        res.algo_name = "DP Bitmask (Subset DP)";
        if (n > EXACT_N || k > EXACT_K) { setSkip(res.algo_name, EXACT_N, EXACT_K); return res; }
        solve3();
    } else if (algo_id == "sub4") {
        res.algo_name = "Multi-Strategy Greedy + LQ Repair";
        solve4();
    } else if (algo_id == "sub5") {
        res.algo_name = "Sequential 0/1 Knapsack DP";
        solve5();
    } else if (algo_id == "sub6") {
        res.algo_name = "Local Search (Add/Replace + Knapsack Repack)";
        solve6();
    } else {
        res.status = "INVALID";
        res.feasible = false;
        res.message = "Khong ton tai thuat toan: " + algo_id;
        return res;
    }

    auto t1 = chrono::steady_clock::now();

    res.benefit = ans;
    res.time_ms = chrono::duration<double, milli>(t1 - t0).count();
    res.is_timeout = timed_out;
    if (timed_out) {
        res.message = "Dung som do vuot timeout (" + to_string(static_cast<int>(timeout_ms)) + " ms).";
    }
    res.nodes_visited = nodes_visited;
    res.pruned_lq = pruned_lq;
    res.pruned_ub = pruned_ub;
    res.initial_benefit = init_ans;
    res.ls_iterations = ls_rounds;

    res.assign_out.assign(n + 1, 0);
    for (int i = 1; i <= n; i++)
        res.assign_out[i] = save[i];

    verifyAndFinalize(res);
    return res;
}
