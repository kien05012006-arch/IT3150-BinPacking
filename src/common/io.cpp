#include "io.h"

#include <fstream>
#include <iomanip>
#include <sstream>

using namespace std;

static bool nextNonEmptyLine(istream& in, string& line) {
    while (getline(in, line)) {
        size_t first = line.find_first_not_of(" \t\r\n");
        if (first != string::npos) {
            line = line.substr(first);
            return true;
        }
    }
    return false;
}

static string jsonEscape(const string& s) {
    string out;
    out.reserve(s.size() + 8);
    for (char ch : s) {
        switch (ch) {
            case '\"': out += "\\\""; break;
            case '\\': out += "\\\\"; break;
            case '\n': out += "\\n"; break;
            case '\r': out += "\\r"; break;
            case '\t': out += "\\t"; break;
            default: out += ch; break;
        }
    }
    return out;
}

static string serializeInstance() {
    ostringstream os;
    int sum_w = 0, sum_p = 0, sum_lq = 0, sum_uq = 0, max_uq = 0;
    for (int i = 1; i <= n; i++) {
        sum_w += w[i];
        sum_p += p[i];
    }
    for (int j = 1; j <= k; j++) {
        sum_lq += lq[j];
        sum_uq += uq[j];
        if (uq[j] > max_uq) max_uq = uq[j];
    }
    os << "{"
       << "\"source\":\"" << jsonEscape(source_name) << "\","
       << "\"n\":" << n << ","
       << "\"k\":" << k << ","
       << "\"sum_w\":" << sum_w << ","
       << "\"sum_p\":" << sum_p << ","
       << "\"sum_lq\":" << sum_lq << ","
       << "\"sum_uq\":" << sum_uq << ","
       << "\"max_uq\":" << max_uq << ","
       << "\"orders\":[";
    for (int i = 1; i <= n; i++) {
        if (i > 1) os << ",";
        os << "{\"id\":" << i << ",\"w\":" << w[i] << ",\"p\":" << p[i] << "}";
    }
    os << "],\"trucks\":[";
    for (int j = 1; j <= k; j++) {
        if (j > 1) os << ",";
        os << "{\"id\":" << j << ",\"lq\":" << lq[j]
           << ",\"uq\":" << uq[j] << ",\"c\":" << c[j] << "}";
    }
    os << "]}";
    return os.str();
}

static string serializeSingleResult(const SolveResult& res) {
    ostringstream os;
    os << fixed << setprecision(3);
    os << "{";
    os << "\"algo_id\":\"" << jsonEscape(res.algo_id) << "\",";
    os << "\"algo_name\":\"" << jsonEscape(res.algo_name) << "\",";
    os << "\"status\":\"" << jsonEscape(res.status) << "\",";
    os << "\"message\":\"" << jsonEscape(res.message) << "\",";
    os << "\"benefit\":" << res.benefit << ",";
    os << "\"total_revenue\":" << res.total_revenue << ",";
    os << "\"total_truck_cost\":" << res.total_truck_cost << ",";
    os << "\"served_orders\":" << res.served_orders << ",";
    os << "\"trucks_used\":" << res.trucks_used << ",";
    os << "\"time_ms\":" << res.time_ms << ",";
    os << "\"feasible\":" << (res.feasible ? "true" : "false") << ",";
    os << "\"timed_out\":" << (res.is_timeout ? "true" : "false") << ",";
    os << "\"nodes_visited\":" << res.nodes_visited << ",";
    os << "\"pruned_lq\":" << res.pruned_lq << ",";
    os << "\"pruned_ub\":" << res.pruned_ub << ",";
    os << "\"initial_benefit\":" << res.initial_benefit << ",";
    os << "\"ls_iterations\":" << res.ls_iterations << ",";

    os << "\"assign\":[";
    for (size_t i = 1; i < res.assign_out.size(); i++) {
        if (i > 1) os << ",";
        os << res.assign_out[i];
    }
    os << "],\"trucks\":[";
    for (size_t j = 0; j < res.trucks.size(); j++) {
        if (j > 0) os << ",";
        const auto& t = res.trucks[j];
        os << "{"
           << "\"id\":" << t.id << ","
           << "\"lq\":" << t.lq << ","
           << "\"uq\":" << t.uq << ","
           << "\"c\":" << t.c << ","
           << "\"load\":" << t.load << ","
           << "\"revenue\":" << t.revenue << ","
           << "\"net_profit\":" << t.net_profit << ","
           << "\"active\":" << (t.active ? "true" : "false") << ","
           << "\"valid\":" << (t.valid ? "true" : "false") << ","
           << "\"orders\":[";
        for (size_t idx = 0; idx < t.orders.size(); idx++) {
            if (idx > 0) os << ",";
            os << t.orders[idx];
        }
        os << "]}";
    }
    os << "]}";
    return os.str();
}

bool readInstance(istream& in, string& err) {
    string line;
    if (!nextNonEmptyLine(in, line)) {
        err = "Du lieu rong (khong doc duoc N, K).";
        return false;
    }
    {
        istringstream iss(line);
        if (!(iss >> n >> k) || n <= 0 || k <= 0) {
            err = "Dong dau tien khong hop le (can 2 so nguyen duong N K).";
            return false;
        }
    }
    if (n >= N || k >= K) {
        err = "Vuot gioi han mang (N < " + to_string(N) + ", K < " + to_string(K) + ").";
        return false;
    }

    for (int i = 1; i <= n; i++) {
        if (!nextNonEmptyLine(in, line)) {
            err = "Thieu dong don hang thu " + to_string(i) + ".";
            return false;
        }
        istringstream iss(line);
        if (!(iss >> w[i] >> p[i]) || w[i] <= 0 || p[i] < 0) {
            err = "Don hang thu " + to_string(i) + " khong hop le.";
            return false;
        }
    }

    for (int j = 1; j <= k; j++) {
        if (!nextNonEmptyLine(in, line)) {
            err = "Thieu dong xe tai thu " + to_string(j) + ".";
            return false;
        }
        istringstream iss(line);
        int lq_val = 0, uq_val = 0, c_val = 0;
        if (!(iss >> lq_val >> uq_val)) {
            err = "Xe tai thu " + to_string(j) + " khong hop le.";
            return false;
        }
        if (!(iss >> c_val))
            c_val = 0; // Ho tro dinh dang 2 cot bai Hard
        if (lq_val < 0 || uq_val < lq_val || c_val < 0) {
            err = "Rang buoc xe thu " + to_string(j) + " khong hop le.";
            return false;
        }
        if (uq_val >= U) {
            err = "Tai trong UQ xe thu " + to_string(j) + " vuot U=" + to_string(U - 1) + ".";
            return false;
        }
        lq[j] = lq_val;
        uq[j] = uq_val;
        c[j] = c_val;
    }

    reset_order_truck_arrays();
    return true;
}

bool loadInstanceFromFile(const string& filepath, string& err) {
    ifstream fin(filepath);
    if (!fin.is_open()) {
        err = "Khong the mo file: " + filepath;
        return false;
    }
    source_name = filepath;
    return readInstance(fin, err);
}

void printHustackOutput(const SolveResult& res, ostream& out) {
    out << res.served_orders << '\n';
    for (size_t i = 1; i < res.assign_out.size(); i++)
        if (res.assign_out[i] > 0)
            out << i << ' ' << res.assign_out[i] << '\n';
}

void printPrettyResult(const SolveResult& res, ostream& out) {
    out << "============================================================\n";
    out << "Algorithm : " << res.algo_id << " - " << res.algo_name << "\n";
    out << "Instance  : " << (source_name.empty() ? "stdin" : source_name)
        << " (N=" << n << ", K=" << k << ")\n";
    out << "Status    : " << res.status << (res.feasible ? " [VERIFIED OK]" : " [VERIFY FAILED]");
    if (!res.message.empty()) out << " (" << res.message << ")";
    out << "\n";
    out << "Benefit   : " << res.benefit
        << "  (Revenue=" << res.total_revenue << ", TruckCost=" << res.total_truck_cost << ")\n";
    out << "Coverage  : " << res.served_orders << "/" << n << " orders, "
        << res.trucks_used << "/" << k << " trucks\n";
    out << fixed << setprecision(3);
    out << "Time      : " << res.time_ms << " ms";
    if (res.nodes_visited > 0) {
        out << " | Nodes=" << res.nodes_visited;
        if (res.pruned_lq > 0 || res.pruned_ub > 0)
            out << " (Pruned LQ=" << res.pruned_lq << ", UB=" << res.pruned_ub << ")";
    }
    if (res.algo_id == "sub6") {
        out << " | Init=" << res.initial_benefit
            << " -> Final=" << res.benefit
            << " (+" << (res.benefit - res.initial_benefit) << ", "
            << res.ls_iterations << " rounds)";
    }
    out << "\n";
    if (k <= 20 && !res.trucks.empty()) {
        out << "------------------------------------------------------------\n";
        out << "Truck |   Load  |  [LQ, UQ]  |  Rev | Cost |  Net | Status\n";
        for (const auto& t : res.trucks) {
            out << setw(5) << t.id << " | "
                << setw(7) << t.load << " | ["
                << setw(4) << t.lq << "," << setw(4) << t.uq << "] | "
                << setw(4) << t.revenue << " | "
                << setw(4) << t.c << " | "
                << setw(4) << t.net_profit << " | "
                << (t.active ? "ACTIVE" : "IDLE") << "\n";
        }
    }
    out << "============================================================\n";
}

string resultToJson(const SolveResult& res, bool include_instance) {
    ostringstream os;
    os << "{";
    if (include_instance)
        os << "\"instance\":" << serializeInstance() << ",";
    os << "\"result\":" << serializeSingleResult(res) << "}";
    return os.str();
}

string multiResultsToJson(const vector<SolveResult>& results) {
    ostringstream os;
    os << "{\"instance\":" << serializeInstance() << ",\"results\":[";
    for (size_t i = 0; i < results.size(); i++) {
        if (i > 0) os << ",";
        os << serializeSingleResult(results[i]);
    }
    os << "]}";
    return os.str();
}
