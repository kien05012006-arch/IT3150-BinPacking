#include "common/constants.h"
#include "common/io.h"
#include "solvers/solver.h"

#include <iostream>
#include <string>
#include <vector>

using namespace std;

static void printUsage(const char* prog) {
    cout << "Generalized Bin Packing [LQ, UQ] + Operation Cost Solver (IT3150 Project I)\n\n"
         << "Usage:\n"
         << "  " << prog << " --algo <id> [--input <file>] [--json | --hustack] [--timeout <ms>]\n"
         << "  " << prog << " --list-algos [--json]\n\n"
         << "Options:\n"
         << "  --algo <id>       sub1 | sub2 | sub3 | sub4 | sub5 | sub6 | exact | heuristic | all (default: sub6)\n"
         << "  --input <file>    Path to .inp file (if omitted, reads from stdin)\n"
         << "  --json            Output structured JSON (for Python benchmark & Streamlit UI)\n"
         << "  --hustack         Output strict HUSTack format (m followed by m lines of 'i b')\n"
         << "  --timeout <ms>    Time limit in ms for exact solvers (default: 10000)\n"
         << "  --list-algos      List all 6 available algorithms and their limits\n"
         << "  --help            Show this help message\n";
}

static void printAlgoList(bool as_json) {
    auto algos = getAvailableAlgorithms();
    if (as_json) {
        cout << "[";
        for (size_t i = 0; i < algos.size(); i++) {
            if (i > 0) cout << ",";
            const auto& a = algos[i];
            cout << "{\"id\":\"" << a.id << "\",\"name\":\"" << a.name
                 << "\",\"type\":\"" << a.type << "\",\"complexity\":\"" << a.complexity
                 << "\",\"max_n\":" << a.max_n << ",\"max_k\":" << a.max_k << "}";
        }
        cout << "]\n";
        return;
    }
    for (const auto& a : algos) {
        cout << a.id << " | " << a.type << " | " << a.name
             << " [" << a.complexity << "] (N<=" << a.max_n << ", K<=" << a.max_k << ")\n";
    }
}

int main(int argc, char* argv[]) {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string algo = "sub6";
    string input_path;
    bool json_mode = false;
    bool hustack_mode = false;
    bool list_mode = false;
    double timeout_ms = TIMEOUT_MS;

    for (int i = 1; i < argc; i++) {
        string arg = argv[i];
        if (arg == "--help" || arg == "-h") {
            printUsage(argv[0]);
            return 0;
        } else if (arg == "--list-algos") {
            list_mode = true;
        } else if (arg == "--json") {
            json_mode = true;
        } else if (arg == "--hustack") {
            hustack_mode = true;
        } else if ((arg == "--algo" || arg == "-a") && i + 1 < argc) {
            algo = argv[++i];
        } else if ((arg == "--input" || arg == "-i") && i + 1 < argc) {
            input_path = argv[++i];
        } else if ((arg == "--timeout" || arg == "-t") && i + 1 < argc) {
            timeout_ms = stod(argv[++i]);
        } else {
            cerr << "Unknown or incomplete argument: " << arg << "\n";
            printUsage(argv[0]);
            return 1;
        }
    }

    if (list_mode) {
        printAlgoList(json_mode);
        return 0;
    }

    string err;
    bool ok = input_path.empty()
        ? readInstance(cin, err)
        : loadInstanceFromFile(input_path, err);

    if (!ok) {
        if (json_mode)
            cout << "{\"error\":\"" << err << "\"}\n";
        else
            cerr << "Error reading input: " << err << "\n";
        return 1;
    }

    vector<string> targets;
    if (algo == "all") targets = {"sub1", "sub2", "sub3", "sub4", "sub5", "sub6"};
    else if (algo == "exact") targets = {"sub1", "sub2", "sub3"};
    else if (algo == "heuristic") targets = {"sub4", "sub5", "sub6"};
    else targets = {algo};

    if (targets.size() == 1) {
        SolveResult res = runAlgorithmById(targets[0], timeout_ms);
        if (json_mode) cout << resultToJson(res, true) << '\n';
        else if (hustack_mode) printHustackOutput(res, cout);
        else printPrettyResult(res, cout);
        return res.feasible ? 0 : 2;
    }

    vector<SolveResult> results;
    bool all_ok = true;
    for (const auto& id : targets) {
        auto r = runAlgorithmById(id, timeout_ms);
        if (!r.feasible) all_ok = false;
        results.push_back(std::move(r));
    }

    if (json_mode) cout << multiResultsToJson(results) << '\n';
    else {
        for (const auto& r : results)
            printPrettyResult(r, cout);
    }
    return all_ok ? 0 : 2;
}
