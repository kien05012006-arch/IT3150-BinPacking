#include "verify.h"

using namespace std;

void verifyAndFinalize(SolveResult& res) {
    if (res.status == "SKIPPED") {
        res.feasible = true;
        return;
    }

    if (static_cast<int>(res.assign_out.size()) != n + 1)
        res.assign_out.assign(n + 1, 0);

    res.trucks.clear();
    res.trucks.resize(k);
    for (int j = 1; j <= k; j++) {
        auto& t = res.trucks[j - 1];
        t.id = j; t.lq = lq[j]; t.uq = uq[j]; t.c = c[j];
    }

    bool ok = true;
    string err;
    int served = 0, total_rev = 0;

    for (int i = 1; i <= n; i++) {
        int j = res.assign_out[i];
        if (j < 0 || j > k) {
            ok = false;
            err = "Don hang " + to_string(i) + " gan vao xe khong hop le.";
            continue;
        }
        if (j > 0) {
            auto& t = res.trucks[j - 1];
            t.load += w[i];
            t.revenue += p[i];
            t.orders.push_back(i);
            served++;
            total_rev += p[i];
        }
    }

    int total_cost = 0, used_trucks = 0;
    for (int j = 1; j <= k; j++) {
        auto& t = res.trucks[j - 1];
        if (t.load > 0) {
            t.active = true;
            used_trucks++;
            total_cost += t.c;
            t.net_profit = t.revenue - t.c;
            if (t.load < t.lq || t.load > t.uq) {
                t.valid = false;
                ok = false;
                if (err.empty()) {
                    err = "Xe " + to_string(j) + " tai " + to_string(t.load)
                        + " ngoai [" + to_string(t.lq) + ", " + to_string(t.uq) + "].";
                }
            }
        }
    }

    if (ok && total_rev - total_cost != res.benefit) {
        ok = false;
        err = "Loi nhuan bao cao (" + to_string(res.benefit)
            + ") khac thuc te (" + to_string(total_rev - total_cost) + ").";
    }

    res.total_revenue = total_rev;
    res.total_truck_cost = total_cost;
    res.served_orders = served;
    res.trucks_used = used_trucks;
    res.feasible = ok;

    if (!ok) {
        res.status = "INVALID";
        res.message = err;
    } else if (res.is_timeout) {
        res.status = "TIMEOUT";
    } else {
        res.status = "OK";
    }
}
