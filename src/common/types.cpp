#include "types.h"
#include <iostream>

using namespace std;

int n, k, ans, best, cur;
int w[N], p[N], lq[K], uq[K], c[K];
int load[K], assign[N], save[N], trPrice[K];
Order ord[N];
Truck tr[K];

int64_t nodes_visited = 0, pruned_lq = 0, pruned_ub = 0;
int init_ans = 0, ls_rounds = 0;
bool timed_out = false;
double cur_timeout_ms = TIMEOUT_MS;
string source_name;

void check_ans() {
    for (int j = 1; j <= k; j++)
        if (load[j] && (load[j] < lq[j] || load[j] > uq[j]))
            return;
    if (cur > ans) {
        ans = cur;
        best = 0;
        for (int i = 1; i <= n; i++) {
            save[i] = assign[i];
            if (save[i])
                best++;
        }
    }
}

void print_ans() {
    cout << best << '\n';
    for (int i = 1; i <= n; i++)
        if (save[i])
            cout << i << " " << save[i] << '\n';
}

void reset_order_truck_arrays() {
    for (int i = 1; i <= n; i++)
        ord[i] = {w[i], p[i], i};
    for (int j = 1; j <= k; j++)
        tr[j] = {lq[j], uq[j], c[j], j};
}
