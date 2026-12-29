#include "solver.h"
#include <algorithm>

using namespace std;

static int oldAssign[N];

static bool tryAddAndReplace() {
    for (int i = 1; i <= n; i++)
        if (!assign[i])
            for (int j = 1; j <= k; j++)
                if (load[j] && load[j] + w[i] <= uq[j]) {
                    assign[i] = j;
                    load[j] += w[i];
                    trPrice[j] += p[i];
                    cur += p[i];
                    return true;
                }
    for (int u = 1; u <= n; u++)
        if (!assign[u]) {
            int bestV = 0, bestGain = 0;
            for (int v = 1; v <= n; v++) {
                int j = assign[v];
                if (!j || p[u] <= p[v])
                    continue;
                int newLoad = load[j] - w[v] + w[u];
                if (newLoad >= lq[j] && newLoad <= uq[j] && p[u] - p[v] > bestGain) {
                    bestGain = p[u] - p[v];
                    bestV = v;
                }
            }
            if (bestV) {
                int j = assign[bestV];
                assign[bestV] = 0;
                assign[u] = j;
                load[j] += w[u] - w[bestV];
                trPrice[j] += bestGain;
                cur += bestGain;
                return true;
            }
        }
    return false;
}

static int truckGain(int j) {
    return (load[j] ? trPrice[j] - c[j] : 0);
}

static void rebuildState() {
    fill(load + 1, load + k + 1, 0);
    fill(trPrice + 1, trPrice + k + 1, 0);
    for (int i = 1; i <= n; i++)
        if (assign[i]) {
            int j = assign[i];
            load[j] += w[i];
            trPrice[j] += p[i];
        }
    cur = 0;
    for (int j = 1; j <= k; j++)
        if (load[j])
            cur += trPrice[j] - c[j];
}

static bool tryRepackOne(int j) {
    int oldGain = truckGain(j);
    for (int i = 1; i <= n; i++) {
        oldAssign[i] = assign[i];
        if (assign[i] == j)
            assign[i] = 0;
    }
    int newGain = packOneTruck(j);
    if (newGain > oldGain) {
        rebuildState();
        return true;
    }
    for (int i = 1; i <= n; i++)
        assign[i] = oldAssign[i];
    return false;
}

static bool tryRepackPair(int j1, int j2) {
    int oldGain = truckGain(j1) + truckGain(j2);
    for (int i = 1; i <= n; i++) {
        int j = assign[i];
        oldAssign[i] = j;
        if (j == j1 || j == j2)
            assign[i] = 0;
    }
    int newGain = packOneTruck(j2) + packOneTruck(j1);
    if (newGain > oldGain) {
        rebuildState();
        return true;
    }
    for (int i = 1; i <= n; i++) {
        int j = oldAssign[i];
        assign[i] = j;
        if (j == j1 || j == j2)
            assign[i] = 0;
    }
    newGain = packOneTruck(j1) + packOneTruck(j2);
    if (newGain > oldGain) {
        rebuildState();
        return true;
    }
    for (int i = 1; i <= n; i++)
        assign[i] = oldAssign[i];
    return false;
}

void solve6() {
    ans = 0; best = 0;
    fill(save + 1, save + n + 1, 0);
    for (int i = 1; i <= 3; i++)
        for (int j = 1; j <= 2; j++)
            runGreedy(i, j);
    for (int i = 1; i <= 4; i++)
        runSeqKnapsack(i);

    init_ans = ans;
    ls_rounds = 0;

    for (int i = 1; i <= n; i++)
        assign[i] = save[i];
    rebuildState();

    bool improved = true;
    while (improved) {
        improved = false;
        ls_rounds++;
        if (tryAddAndReplace()) {
            improved = true;
            continue;
        }
        for (int j = 1; j <= k; j++)
            if (tryRepackOne(j))
                improved = true;
        if (improved)
            continue;
        if (k <= PAIR_K) {
            for (int j1 = 1; j1 <= k && !improved; j1++)
                for (int j2 = j1 + 1; j2 <= k && !improved; j2++)
                    if (tryRepackPair(j1, j2))
                        improved = true;
        }
        else {
            for (int j2 = 1; j2 <= k && !improved; j2++) {
                if (load[j2])
                    continue;
                for (int j1 = 1; j1 <= k && !improved; j1++) {
                    if (j1 == j2 || !load[j1])
                        continue;
                    if (tryRepackPair(j1, j2))
                        improved = true;
                }
            }
            for (int j1 = 1; j1 <= k && !improved; j1++)
                for (int j2 = j1 + 1; j2 <= min(k, j1 + PAIR_SPAN) && !improved; j2++)
                    if (tryRepackPair(j1, j2))
                        improved = true;
        }
    }
    check_ans();
}
