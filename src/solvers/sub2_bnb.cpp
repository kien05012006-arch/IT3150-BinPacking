#include "solver.h"
#include <algorithm>
#include <chrono>

using namespace std;

static int W[N];
static chrono::steady_clock::time_point t_start;

static bool cmp(Order x, Order y) {
    // (x.p / x.w) > (y.p / y.w)
    return 1LL * x.p * y.w > 1LL * x.w * y.p;
}

static bool canPrune1(int i) {
    int need = 0;
    for (int j = 1; j <= k; j++)
        if (load[j] && load[j] < lq[j])
            need += lq[j] - load[j];
    return (need > W[i]);
}

static bool canPrune2(int i) {
    int remLoad = 0;
    for (int j = 1; j <= k; j++)
        if (load[j] > 0 || lq[j] <= W[i])
            remLoad += uq[j] - load[j];
    int maxAdd = 0;
    for (int j = i; j <= n && remLoad > 0; j++)
        if (ord[j].w <= remLoad) {
            remLoad -= ord[j].w;
            maxAdd += ord[j].p;
        }
        else {
            maxAdd += (ord[j].p * remLoad) / ord[j].w;
            break;
        }
    return (cur + maxAdd <= ans);
}

static void Try2(int i) {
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
    if (i == n + 1) {
        check_ans();
        return;
    }
    if (canPrune1(i)) {
        pruned_lq++;
        return;
    }
    if (canPrune2(i)) {
        pruned_ub++;
        return;
    }
    for (int j = 1; j <= k; j++) {
        if (load[j] + ord[i].w > uq[j])
            continue;
        if (!load[j] && W[i] < lq[j])
            continue;
        assign[ord[i].id] = j;
        load[j] += ord[i].w;
        cur += ord[i].p;
        if (load[j] == ord[i].w)
            cur -= c[j];
        Try2(i + 1);
        load[j] -= ord[i].w;
        cur -= ord[i].p;
        if (!load[j])
            cur += c[j];
        if (timed_out)
            return;
    }
    assign[ord[i].id] = 0;
    Try2(i + 1);
}

void solve2() {
    ans = 0; best = 0; cur = 0;
    nodes_visited = 0; pruned_lq = 0; pruned_ub = 0; timed_out = false;
    fill(load + 1, load + k + 1, 0);
    fill(assign + 1, assign + n + 1, 0);
    fill(save + 1, save + n + 1, 0);
    sort(ord + 1, ord + n + 1, cmp);
    W[n + 1] = 0;
    for (int i = n; i >= 1; i--)
        W[i] = W[i + 1] + ord[i].w;
    t_start = chrono::steady_clock::now();
    Try2(1);
}
