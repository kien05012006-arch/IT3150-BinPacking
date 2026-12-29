#include "solver.h"
#include <algorithm>

using namespace std;

static int dp[U];
static bool mark[N][U];

static bool cmpTr1(Truck a, Truck b) {
    // a.c / a.uq < b.c / b.uq
    if (1LL * a.c * b.uq != 1LL * b.c * a.uq)
        return 1LL * a.c * b.uq < 1LL * b.c * a.uq;
    if (a.uq != b.uq)
        return a.uq > b.uq;
    return a.uq - a.lq < b.uq - b.lq;
}

static bool cmpTr2(Truck a, Truck b) {
    if (a.uq - a.lq != b.uq - b.lq)
        return a.uq - a.lq < b.uq - b.lq;
    return a.uq > b.uq;
}

static bool cmpTr3(Truck a, Truck b) {
    return a.uq > b.uq;
}

static bool cmpTr4(Truck a, Truck b) {
    return a.uq < b.uq;
}

int packOneTruck(int j) {
    for (int cap = 1; cap <= uq[j]; cap++)
        dp[cap] = -INF;
    dp[0] = 0;
    for (int i = 1; i <= n; i++) {
        if (assign[i])
            continue;
        for (int cap = uq[j]; cap >= w[i]; cap--) {
            mark[i][cap] = 0;
            if (dp[cap - w[i]] == -INF)
                continue;
            if (dp[cap - w[i]] + p[i] > dp[cap]) {
                dp[cap] = dp[cap - w[i]] + p[i];
                mark[i][cap] = 1;
            }
        }
    }
    int bestCap = -1, bestP = -INF;
    for (int cap = lq[j]; cap <= uq[j]; cap++)
        if (dp[cap] > bestP) {
            bestP = dp[cap];
            bestCap = cap;
        }
    if (bestCap == -1 || bestP <= c[j])
        return 0;
    for (int i = n; i >= 1; i--) {
        if (!assign[i] && bestCap >= w[i] && mark[i][bestCap]) {
            assign[i] = j;
            bestCap -= w[i];
        }
    }
    return bestP - c[j];
}

void runSeqKnapsack(int truckMode) {
    if (truckMode == 1)
        sort(tr + 1, tr + k + 1, cmpTr1);
    if (truckMode == 2)
        sort(tr + 1, tr + k + 1, cmpTr2);
    if (truckMode == 3)
        sort(tr + 1, tr + k + 1, cmpTr3);
    if (truckMode == 4)
        sort(tr + 1, tr + k + 1, cmpTr4);
    cur = 0;
    fill(load + 1, load + k + 1, 0);
    fill(assign + 1, assign + n + 1, 0);
    for (int j = 1; j <= k; j++)
        cur += packOneTruck(tr[j].id);
    check_ans();
}

void solve5() {
    ans = 0; best = 0;
    fill(save + 1, save + n + 1, 0);
    for (int i = 1; i <= 4; i++)
        runSeqKnapsack(i);
}
