#include "solver.h"
#include <algorithm>

using namespace std;

static int sumW[M], sumP[M], f[10][M], dp[10][M], trace[10][M];

void solve3() {
    ans = 0; best = 0; cur = 0;
    fill(load + 1, load + k + 1, 0);
    fill(assign + 1, assign + n + 1, 0);
    fill(save + 1, save + n + 1, 0);
    int m = (1 << n) - 1;
    for (int mask = 0; mask <= m; mask++) {
        sumW[mask] = sumP[mask] = 0;
        for (int i = 1; i <= n; i++)
            if (mask & (1 << (i - 1))) {
                sumW[mask] += w[i];
                sumP[mask] += p[i];
            }
    }
    for (int i = 0; i <= k; i++)
        for (int mask = 0; mask <= m; mask++)
            dp[i][mask] = -INF, f[i][mask] = -INF;
    for (int i = 1; i <= k; i++)
        for (int mask = 0; mask <= m; mask++)
            if (!mask)
                f[i][mask] = 0;
            else
                if (lq[i] <= sumW[mask] && sumW[mask] <= uq[i])
                    f[i][mask] = sumP[mask] - c[i];
    for (int mask = 0; mask <= m; mask++)
        dp[1][mask] = f[1][mask], trace[1][mask] = mask;
    for (int i = 2; i <= k; i++)
        for (int mask = 0; mask <= m; mask++) {
            dp[i][mask] = dp[i - 1][mask];
            trace[i][mask] = 0;
            for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
                int prev = mask ^ sub;
                if (f[i][sub] == -INF || dp[i - 1][prev] == -INF)
                    continue;
                int candidate = dp[i - 1][prev] + f[i][sub];
                if (candidate > dp[i][mask]) {
                    dp[i][mask] = candidate;
                    trace[i][mask] = sub;
                }
            }
        }
    int bestMask = 0;
    for (int mask = 0; mask <= m; mask++)
        if (dp[k][mask] > cur) {
            cur = dp[k][mask];
            bestMask = mask;
        }
    for (int j = k; j >= 1; j--) {
        int sub = trace[j][bestMask];
        for (int i = 1; i <= n; i++)
            if (sub & (1 << (i - 1))) {
                assign[i] = j;
                load[j] += w[i];
            }
        bestMask ^= sub;
    }
    check_ans();
}
