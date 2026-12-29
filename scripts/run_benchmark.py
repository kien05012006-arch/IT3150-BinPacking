#!/usr/bin/env python3
"""
Chạy benchmark tự động cho 6 thuật toán (sub1..sub6) trên toàn bộ 54 testcase chuẩn.
Gọi trực tiếp file thực thi C++ `./build/solver --json`.

Đầu ra:
  - results/benchmark_full.csv : Bảng số liệu chi tiết từng lần chạy (test, algo)
  - results/summary.md         : Báo cáo tóm tắt theo từng nhóm test
"""

import csv
import json
import os
import statistics
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOLVER = ROOT / "build" / "solver"
DATA_DIR = ROOT / "data"
MANIFEST = DATA_DIR / "manifest.csv"
RESULTS_DIR = ROOT / "results"
OUT_CSV = RESULTS_DIR / "benchmark_full.csv"
OUT_MD = RESULTS_DIR / "summary.md"

EXACT_TIMEOUT_MS = 3000  # 3 giây cho Sub 1 để đo rõ điểm bùng nổ thời gian mà không đợi quá lâu


def run_solver(algo_mode: str, inp_path: Path, timeout_ms: int = EXACT_TIMEOUT_MS) -> dict:
    cmd = [
        str(SOLVER),
        "--algo", algo_mode,
        "--input", str(inp_path),
        "--json",
        "--timeout", str(timeout_ms),
    ]
    proc = subprocess.run(cmd, text=True, capture_output=True, check=True)
    return json.loads(proc.stdout)


def main():
    if not SOLVER.exists():
        print(f"[ERROR] Chưa biên dịch solver tại {SOLVER}. Hãy chạy `make` trước!", file=sys.stderr)
        sys.exit(1)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    with open(MANIFEST, encoding="utf-8") as f:
        manifest_rows = list(csv.DictReader(f))

    all_records = []
    per_test = {}  # file -> {meta, algos: {algo_id: record}}

    print(f"Đang chạy benchmark trên {len(manifest_rows)} testcase (timeout exact = {EXACT_TIMEOUT_MS} ms)...")

    for idx, mrow in enumerate(manifest_rows, 1):
        rel_file = mrow["file"]
        cat = mrow["category"]
        inp_path = DATA_DIR / rel_file
        n = int(mrow["N"])
        k = int(mrow["K"])
        max_uq = int(mrow["max_UQ"])
        sum_p = int(mrow["sum_p"])
        has_cost = int(mrow["has_cost"])

        algo_mode = "all" if (n <= 15 and k <= 4) else "heuristic"
        payload = run_solver(algo_mode, inp_path)
        results = payload["results"]

        # Lấy OPT chính xác từ sub3 (hoặc sub2) nếu là test cỡ nhỏ
        opt_val = None
        res_by_id = {r["algo_id"]: r for r in results}
        if "sub3" in res_by_id and res_by_id["sub3"]["status"] == "OK":
            opt_val = res_by_id["sub3"]["benefit"]
        elif "sub2" in res_by_id and res_by_id["sub2"]["status"] == "OK":
            opt_val = res_by_id["sub2"]["benefit"]

        # Cập nhật lại OPT chính xác vào manifest
        mrow["OPT"] = "" if opt_val is None else str(opt_val)

        per_test[rel_file] = {
            "category": cat, "file": rel_file, "N": n, "K": k,
            "max_UQ": max_uq, "sum_p": sum_p, "has_cost": has_cost,
            "OPT": opt_val, "algos": {}
        }

        for r in results:
            assert r["feasible"], f"Nghiệm KHÔNG hợp lệ trên {rel_file} ({r['algo_id']}): {r['message']}"
            ben = r["benefit"]
            gap_pct = ""
            opt_pct = ""
            if opt_val is not None:
                if opt_val > 0:
                    gap_pct = round(100.0 * (opt_val - ben) / opt_val, 3)
                    opt_pct = round(100.0 * ben / opt_val, 3)
                else:
                    gap_pct = 0.0
                    opt_pct = 100.0

            rec = {
                "category": cat,
                "file": rel_file,
                "N": n,
                "K": k,
                "max_UQ": max_uq,
                "sum_p": sum_p,
                "has_cost": has_cost,
                "algo_id": r["algo_id"],
                "algo_name": r["algo_name"],
                "status": r["status"],
                "feasible": int(r["feasible"]),
                "benefit": ben,
                "OPT": "" if opt_val is None else opt_val,
                "opt_pct": opt_pct,
                "gap_pct": gap_pct,
                "total_revenue": r["total_revenue"],
                "total_truck_cost": r["total_truck_cost"],
                "served_orders": r["served_orders"],
                "trucks_used": r["trucks_used"],
                "time_ms": round(r["time_ms"], 3),
                "nodes_visited": r["nodes_visited"],
                "pruned_lq": r["pruned_lq"],
                "pruned_ub": r["pruned_ub"],
                "initial_benefit": r["initial_benefit"],
                "ls_iterations": r["ls_iterations"],
            }
            all_records.append(rec)
            per_test[rel_file]["algos"][r["algo_id"]] = rec

        s6 = res_by_id["sub6"]
        opt_tag = f"OPT={opt_val}" if opt_val is not None else f"UB={sum_p}"
        print(f"  [{idx:02d}/{len(manifest_rows)}] {rel_file:<54} {opt_tag:<10} | "
              f"S4={res_by_id['sub4']['benefit']:<6} S5={res_by_id['sub5']['benefit']:<6} "
              f"S6={s6['benefit']:<6} ({s6['time_ms']:.1f} ms)")

    # 1. Cập nhật lại manifest.csv (đã điền đủ OPT mới) & xuất benchmark_full.csv
    with open(MANIFEST, "w", newline="", encoding="utf-8") as mf:
        w_man = csv.DictWriter(mf, fieldnames=list(manifest_rows[0].keys()))
        w_man.writeheader()
        w_man.writerows(manifest_rows)

    fieldnames = list(all_records[0].keys())
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as cf:
        writer = csv.DictWriter(cf, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(all_records)

    # 2. Xuất báo cáo tóm tắt Markdown + data/README.md
    write_summary_md(per_test, all_records)
    write_data_readme(per_test)
    print(f"\nHoàn tất! Đã ghi:\n  - {OUT_CSV}\n  - {OUT_MD}\n  - {DATA_DIR / 'README.md'}")


def write_data_readme(per_test: dict):
    lines = [
        "# Bộ 54 Testcase Benchmark — Project I (IT3150)\n",
        "**Định dạng thống nhất cho tất cả 54 file `.inp`:**",
        "- Dòng 1: `N K`",
        "- `N` dòng tiếp theo: `w[i] p[i]`",
        "- `K` dòng tiếp theo: `LQ[j] UQ[j] c[j]`\n",
        "## Cấu trúc 3 nhóm theo quy mô `(N, K)`\n",
        "| Thư mục | Quy mô | Số test | Thuật toán áp dụng |",
        "| :--- | :---: | :---: | :--- |",
        "| `01_small/` | `N ≤ 15, K ≤ 4` | **22** | Toàn bộ 6 thuật toán (Chính xác + Heuristic, có sẵn `OPT`) |",
        "| `02_medium/` | `16 ≤ N ≤ 100` | **16** | Greedy, Sequential Knapsack, Local Search (gồm bộ độ nhạy `LQ 0%→99%`) |",
        "| `03_large/` | `N > 100` (`200×10 → 1000×100`) | **16** | Greedy, Sequential Knapsack, Local Search (kịch trần quy mô lớn) |\n",
    ]
    titles = {
        "01_small": "## 1. `01_small/` — Nhóm Cỡ nhỏ (`N ≤ 15, K ≤ 4`, 22 tests)",
        "02_medium": "## 2. `02_medium/` — Nhóm Cỡ vừa (`16 ≤ N ≤ 100`, 16 tests)",
        "03_large": "## 3. `03_large/` — Nhóm Cỡ lớn (`N > 100`, 16 tests)",
    }
    for cat in ["01_small", "02_medium", "03_large"]:
        lines.append(titles[cat] + "\n")
        if cat == "01_small":
            lines.append("| File | `N × K` | `OPT` | Greedy | Seq Knapsack | Local Search |")
            lines.append("| :--- | :---: | :---: | :---: | :---: | :---: |")
            for t in [v for v in per_test.values() if v["category"] == cat]:
                a = t["algos"]
                lines.append(f"| `{Path(t['file']).name}` | `{t['N']}×{t['K']}` | **{t['OPT']}** | {a['sub4']['benefit']} | {a['sub5']['benefit']} | **{a['sub6']['benefit']}** |")
        else:
            lines.append("| File | `N × K` | `max UQ` | Greedy | Seq Knapsack | Local Search (ms) |")
            lines.append("| :--- | :---: | :---: | :---: | :---: | :---: |")
            for t in [v for v in per_test.values() if v["category"] == cat]:
                a = t["algos"]
                lines.append(f"| `{Path(t['file']).name}` | `{t['N']}×{t['K']}` | {t['max_UQ']} | {a['sub4']['benefit']} | {a['sub5']['benefit']} | **{a['sub6']['benefit']}** ({a['sub6']['time_ms']:.1f}) |")
        lines.append("")
    (DATA_DIR / "README.md").write_text("\n".join(lines), encoding="utf-8")


def write_summary_md(per_test: dict, all_records: list):
    lines = []
    lines.append("# Báo cáo Thực nghiệm Tự động — 54 Testcases (6 Thuật toán)\n")
    lines.append(f"- **Tổng số testcase:** `{len(per_test)}` (6 nhóm chuyên biệt)")
    lines.append(f"- **Tổng số lượt chạy kiểm chứng:** `{len(all_records)}` (100% hợp lệ `feasible = true`)")
    lines.append(f"- **Nguồn dữ liệu chi tiết:** [`benchmark_full.csv`](benchmark_full.csv)\n")

    # Bảng 1: Hiệu quả cắt nhánh Exact (22 test có OPT)
    exact_tests = [v for v in per_test.values() if v["OPT"] is not None]
    lines.append("## 1. Thuật toán Chính xác (`Sub 1` vs `Sub 2` vs `Sub 3`) trên 22 test nhỏ (`N ≤ 15, K ≤ 4`)\n")
    lines.append("| Testcase | `N×K` | `OPT` | `Sub 1` (Nodes / ms / Trạng thái) | `Sub 2` (Nodes / ms / Cắt UB+LQ) | `Sub 3` (ms) |")
    lines.append("| :--- | :---: | :---: | :--- | :--- | :---: |")
    for t in exact_tests:
        s1, s2, s3 = t["algos"]["sub1"], t["algos"]["sub2"], t["algos"]["sub3"]
        s1_txt = f"{s1['nodes_visited']:,} / {s1['time_ms']:.2f} ms ({s1['status']})"
        s2_txt = f"{s2['nodes_visited']:,} / {s2['time_ms']:.2f} ms ({s2['pruned_ub'] + s2['pruned_lq']:,})"
        lines.append(f"| `{Path(t['file']).name}` | `{t['N']}×{t['K']}` | **{t['OPT']}** | {s1_txt} | {s2_txt} | {s3['time_ms']:.2f} |")
    lines.append("")

    # Bảng 2: Tổng hợp chất lượng nghiệm % Gap so với OPT của Sub 4, Sub 5, Sub 6 (trên 22 test nhỏ)
    lines.append("## 2. Chất lượng nghiệm Heuristic so với `OPT` tuyệt đối (22 test nhỏ)\n")
    lines.append("| Thuật toán | Số test đạt `100% OPT` | `% Gap` trung bình | `% Gap` lớn nhất | Thời gian TB (ms) |")
    lines.append("| :--- | :---: | :---: | :---: | :---: |")
    for aid, label in [("sub4", "Sub 4 — Multi-Strategy Greedy"),
                       ("sub5", "Sub 5 — Sequential 0/1 Knapsack"),
                       ("sub6", "Sub 6 — Local Search + Repack")]:
        recs = [t["algos"][aid] for t in exact_tests]
        exact_cnt = sum(1 for r in recs if r["benefit"] == r["OPT"])
        gaps = [r["gap_pct"] for r in recs]
        times = [r["time_ms"] for r in recs]
        lines.append(f"| **{label}** | **{exact_cnt}/{len(recs)}** | `{statistics.mean(gaps):.2f}%` | `{max(gaps):.2f}%` | `{statistics.mean(times):.3f}` |")
    lines.append("")

    # Bảng 3: Kết quả nhóm Cỡ vừa (02_medium) & Độ nhạy LQ/UQ
    sens_tests = [v for v in per_test.values() if "sens_lq" in v["file"]]
    lines.append("## 3. Thí nghiệm Độ nhạy theo tỷ lệ chặn dưới `LQ / UQ` (`100 × 20`)\n")
    lines.append("| Testcase | Greedy | Seq Knapsack | Local Search | Chênh lệch (LS - Greedy) |")
    lines.append("| :--- | :---: | :---: | :---: | :---: |")
    for t in sens_tests:
        s4, s5, s6 = t["algos"]["sub4"], t["algos"]["sub5"], t["algos"]["sub6"]
        diff = s6["benefit"] - s4["benefit"]
        pct = 100.0 * diff / max(1, s4["benefit"])
        lines.append(f"| `{Path(t['file']).name}` | {s4['benefit']} | {s5['benefit']} | **{s6['benefit']}** | **+{diff} (+{pct:.1f}%)** |")
    lines.append("")

    # Bảng 4: Tổng hợp tốc độ & lợi nhuận trên nhóm Cỡ lớn (03_large)
    large_tests = [v for v in per_test.values() if v["category"] == "03_large"]
    lines.append("## 4. Khả năng mở rộng trên Nhóm Cỡ lớn (`200×10` → `1000×100`, 16 tests)\n")
    lines.append("| Testcase | `N×K` | Greedy (ms) | Seq Knapsack (ms) | Local Search (ms) | Chênh lệch (LS - Greedy) |")
    lines.append("| :--- | :---: | :---: | :---: | :---: | :---: |")
    for t in large_tests:
        s4, s5, s6 = t["algos"]["sub4"], t["algos"]["sub5"], t["algos"]["sub6"]
        lines.append(f"| `{Path(t['file']).name}` | `{t['N']}×{t['K']}` | "
                     f"{s4['benefit']} ({s4['time_ms']:.1f}) | {s5['benefit']} ({s5['time_ms']:.1f}) | "
                     f"**{s6['benefit']}** ({s6['time_ms']:.1f}) | `+{s6['benefit'] - s4['benefit']}` |")
    lines.append("")

    with open(OUT_MD, "w", encoding="utf-8") as mf:
        mf.write("\n".join(lines))


if __name__ == "__main__":
    main()
