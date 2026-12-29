#include "solver.h"
#include <algorithm>

using namespace std;

static bool cmpOrd1(Order a, Order b) {
    // a.p / a.w > b.p / b.w
    return 1LL * a.p * b.w > 1LL * a.w * b.p;
}

static bool cmpOrd2(Order a, Order b) {
    return a.p > b.p;
}

static bool cmpOrd3(Order a, Order b) {
    return a.w > b.w;
}

static bool cmpTr1(Truck a, Truck b) {
    // a.c / a.uq < b.c / b.uq
    if (1LL * a.c * b.uq != 1LL * b.c * a.uq)
        return 1LL * a.c * b.uq < 1LL * b.c * a.uq;
    return a.uq > b.uq;
}

static bool cmpTr2(Truck a, Truck b) {
    return a.uq - a.lq < b.uq - b.lq;
}

static int findBestTruck(int i) {
    int min1 = INF, bestTr = 0;
    for (int j = 1; j <= k; j++) {
        int t = tr[j].id;
        if (load[t] && load[t] < lq[t] && load[t] + w[i] <= uq[t])
            if (lq[t] - load[t] < min1)
                min1 = lq[t] - load[t], bestTr = t;
    }
    if (min1 != INF)
        return bestTr;
    for (int j = 1; j <= k; j++) {
        int t = tr[j].id;
        if (load[t] && load[t] >= lq[t] && load[t] + w[i] <= uq[t])
            if (uq[t] - (load[t] + w[i]) < min1)
                min1 = uq[t] - (load[t] + w[i]), bestTr = t;
    }
    if (min1 != INF)
        return bestTr;
    for (int j = 1; j <= k; j++) {
        int t = tr[j].id;
        if (!load[t] && w[i] <= uq[t])
            return t;
    }
    return 0;
}

void runGreedy(int orderMode, int truckMode) {
    if (orderMode == 1)
        sort(ord + 1, ord + n + 1, cmpOrd1);
    if (orderMode == 2)
        sort(ord + 1, ord + n + 1, cmpOrd2);
    if (orderMode == 3)
        sort(ord + 1, ord + n + 1, cmpOrd3);
    if (truckMode == 1)
        sort(tr + 1, tr + k + 1, cmpTr1);
    if (truckMode == 2)
        sort(tr + 1, tr + k + 1, cmpTr2);

    fill(load + 1, load + k + 1, 0);
    fill(trPrice + 1, trPrice + k + 1, 0);
    fill(assign + 1, assign + n + 1, 0);
    cur = 0;

    for (int i = 1; i <= n; i++) {
        int u = ord[i].id, j = findBestTruck(u);
        if (j == 0)
            continue;
        load[j] += w[u];
        trPrice[j] += p[u];
        assign[u] = j;
    }
    for (int j = 1; j <= k; j++) {
        int t = tr[j].id;
        if (load[t] && load[t] < lq[t])
            for (int i = 1; i <= n && load[t] < lq[t]; i++) {
                int u = ord[i].id;
                if (!assign[u] && load[t] + w[u] <= uq[t]) {
                    load[t] += w[u];
                    trPrice[t] += p[u];
                    assign[u] = t;
                }
            }
    }
    for (int j = 1; j <= k; j++) {
        int t = tr[j].id;
        if (load[t] && (load[t] < lq[t] || trPrice[t] <= c[t])) {
            load[t] = 0;
            trPrice[t] = 0;
            for (int i = 1; i <= n; i++)
                if (assign[i] == t)
                    assign[i] = 0;
        }
    }
    for (int i = 1; i <= n; i++) {
        int u = ord[i].id;
        if (!assign[u])
            for (int j = 1; j <= k; j++) {
                int t = tr[j].id;
                if (load[t] >= lq[t] && load[t] + w[u] <= uq[t]) {
                    load[t] += w[u];
                    trPrice[t] += p[u];
                    assign[u] = t;
                    break;
                }
            }
    }
    for (int j = 1; j <= k; j++)
        if (load[j])
            cur += trPrice[j] - c[j];
    check_ans();
}

void solve4() {
    ans = 0; best = 0;
    fill(save + 1, save + n + 1, 0);
    for (int i = 1; i <= 3; i++)
        for (int j = 1; j <= 2; j++)
            runGreedy(i, j);
}
