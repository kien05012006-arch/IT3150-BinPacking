#include "solver.h"
#include <algorithm>
#include <chrono>

using namespace std;

static chrono::steady_clock::time_point t_start;

static void Try1(int i) {
    if (timed_out)
        return;
    nodes_visited++;
    if ((nodes_visited & 4095) == 0) {
        double elapsed = chrono::duration<double, milli>(chrono::steady_clock::now() - t_start).count();
        if (elapsed > cur_timeout_ms) {
            timed_out = true;
            return;
        }
    }
    for (int j = 0; j <= k; j++) {
        assign[i] = j;
        if (j != 0) {
            load[j] += w[i];
            cur += p[i];
            if (load[j] == w[i])
                cur -= c[j];
        }
        if (i == n)
            check_ans();
        else
            Try1(i + 1);
        if (j != 0) {
            load[j] -= w[i];
            cur -= p[i];
            if (!load[j])
                cur += c[j];
        }
        if (timed_out)
            return;
    }
}

void solve1() {
    ans = 0; best = 0; cur = 0;
    nodes_visited = 0; timed_out = false;
    fill(load + 1, load + k + 1, 0);
    fill(assign + 1, assign + n + 1, 0);
    fill(save + 1, save + n + 1, 0);
    t_start = chrono::steady_clock::now();
    Try1(1);
}
