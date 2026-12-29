#!/usr/bin/env python3
"""
Vẽ 4 biểu đồ thực nghiệm chuẩn báo cáo (300 DPI) từ `results/benchmark_full.csv`.
Lưu tại `results/charts/`:
  1. chart1_exact_pruning.png   : Hiệu quả cắt nhánh (Sub 1 vs Sub 2 vs Sub 3)
  2. chart2_gap_vs_opt.png      : Chất lượng nghiệm % so với OPT (Sub 4 vs Sub 5 vs Sub 6)
  3. chart3_lq_sensitivity.png  : Độ nhạy theo tỷ lệ chặn dưới LQ/UQ (0% -> 99%)
  4. chart4_scalability_large.png: Khả năng mở rộng quy mô lớn & Bộ đề chính thức Bài Hard
"""

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "results" / "benchmark_full.csv"
CHARTS_DIR = ROOT / "results" / "charts"

# Thiết lập phong cách sạch, sắc nét, hỗ trợ đầy đủ tiếng Việt
plt.rcParams.update({
    "font.family": "sans-serif",
    "font.sans-serif": ["DejaVu Sans", "Arial", "Helvetica"],
    "axes.edgecolor": "#334155",
    "axes.linewidth": 0.9,
    "axes.grid": True,
    "grid.color": "#CBD5E1",
    "grid.linestyle": "--",
    "grid.alpha": 0.55,
    "axes.axisbelow": True,
    "figure.facecolor": "white",
    "axes.facecolor": "#F8FAFC",
    "font.size": 10.5,
})

COLORS = {
    "sub1": "#DC2626",  # Đỏ (Backtrack cơ bản)
    "sub2": "#2563EB",  # Xanh dương (Nhánh cận)
    "sub3": "#7C3AED",  # Tím (DP Bitmask)
    "sub4": "#EA580C",  # Cam (Greedy)
    "sub5": "#0891B2",  # Xanh ngọc (Seq Knapsack)
    "sub6": "#16A34A",  # Xanh lá (Local Search)
}


def plot_chart1_exact_pruning(df: pd.DataFrame):
    """Biểu đồ 1: So sánh số nút duyệt & thời gian chạy Sub 1 vs Sub 2 vs Sub 3 theo N."""
    exact_df = df[df["OPT"].notna() & (df["algo_id"].isin(["sub1", "sub2", "sub3"]))].copy()
    # Chọn các test đại diện tiêu biểu theo N tăng dần từ 5 đến 15
    selected_files = [
        ("01_small/small_01_5x2_basic.inp", "5×2"),
        ("01_small/small_05_8x3_exact_eq.inp", "8×3"),
        ("01_small/small_07_10x3_normal.inp", "10×3"),
        ("01_small/small_09_10x4_tight_ref04.inp", "10×4"),
        ("01_small/small_11_12x4_normal.inp", "12×4"),
        ("01_small/small_12_12x4_tight_ref01.inp", "12×4*"),
        ("01_small/small_13_13x3_tight_ref03.inp", "13×3"),
        ("01_small/small_15_14x4_high_cost.inp", "14×4"),
        ("01_small/small_17_15x3_tight_ref02.inp", "15×3"),
        ("01_small/small_21_15x4_standard.inp", "15×4"),
    ]

    labels, n1, n2, t1, t2, t3, to1 = [], [], [], [], [], [], []
    for frel, lbl in selected_files:
        sub = exact_df[exact_df["file"] == frel].set_index("algo_id")
        if len(sub) < 3:
            continue
        labels.append(lbl)
        n1.append(max(1, sub.loc["sub1", "nodes_visited"]))
        n2.append(max(1, sub.loc["sub2", "nodes_visited"]))
        t1.append(max(0.005, sub.loc["sub1", "time_ms"]))
        t2.append(max(0.005, sub.loc["sub2", "time_ms"]))
        t3.append(max(0.005, sub.loc["sub3", "time_ms"]))
        to1.append(sub.loc["sub1", "status"] == "TIMEOUT")

    x = np.arange(len(labels))
    w = 0.36

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.5, 5.4), dpi=300)
    fig.suptitle("Thí nghiệm 1: Hiệu quả Cắt nhánh & Quy hoạch động trạng thái (Thuật toán Chính xác)",
                 fontsize=13, fontweight="bold", y=0.98)

    # Panel 1: Số nút cây tìm kiếm (Log scale)
    b1 = ax1.bar(x - w / 2, n1, w, label="Sub 1 — Quay lui cơ bản", color=COLORS["sub1"], alpha=0.88)
    ax1.bar(x + w / 2, n2, w, label="Sub 2 — Nhánh cận (Fractional UB + LQ)", color=COLORS["sub2"], alpha=0.92)
    ax1.set_yscale("log")
    ax1.set_xticks(x)
    ax1.set_xticklabels(labels, rotation=28, ha="right")
    ax1.set_ylabel("Số nút cây tìm kiếm đã duyệt (thang Log)")
    ax1.set_xlabel("Quy mô bài toán (N × K)")
    ax1.set_title("So sánh không gian tìm kiếm: Sub 1 vs Sub 2", fontweight="bold", pad=10)
    ax1.set_ylim(10, max(n1) * 28)
    ax1.legend(loc="upper left", frameon=True, facecolor="white", fontsize=9)

    # Đánh dấu TIMEOUT cho các cột Sub 1 chạm giới hạn 3s
    for rect, is_to in zip(b1, to1):
        if is_to:
            ax1.text(rect.get_x() + rect.get_width() / 2, rect.get_height() * 1.35,
                     "TLE\n(>3s)", ha="center", va="bottom", fontsize=7.5,
                     color="#991B1B", fontweight="bold")

    # Panel 2: Thời gian thực thi (Log scale)
    ax2.plot(x, t1, marker="o", linewidth=2.2, markersize=6.5, color=COLORS["sub1"], label="Sub 1 — Quay lui cơ bản")
    ax2.plot(x, t2, marker="s", linewidth=2.2, markersize=6.5, color=COLORS["sub2"], label="Sub 2 — Nhánh cận (B&B)")
    ax2.plot(x, t3, marker="^", linewidth=2.2, markersize=6.5, color=COLORS["sub3"], label="Sub 3 — DP Bitmask O(K·3^N)")
    ax2.axhline(3000, color="#991B1B", linestyle=":", linewidth=1.3, label="Ngưỡng cắt Timeout (3000 ms)")
    ax2.set_yscale("log")
    ax2.set_ylim(0.002, 25000)
    ax2.set_xticks(x)
    ax2.set_xticklabels(labels, rotation=28, ha="right")
    ax2.set_ylabel("Thời gian thực thi (ms — thang Log)")
    ax2.set_xlabel("Quy mô bài toán (N × K)")
    ax2.set_title("Tốc độ thực thi theo quy mô N × K", fontweight="bold", pad=10)
    ax2.legend(loc="upper left", frameon=True, facecolor="white", fontsize=9)

    plt.tight_layout(rect=[0, 0, 1, 0.94])
    out = CHARTS_DIR / "chart1_exact_pruning.png"
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print(f"  Saved {out.name}")


def plot_chart2_gap_vs_opt(df: pd.DataFrame):
    """Biểu đồ 2: Chất lượng nghiệm % so với OPT của Sub 4, Sub 5, Sub 6 trên 22 test nhỏ."""
    exact_df = df[df["OPT"].notna() & (df["algo_id"].isin(["sub4", "sub5", "sub6"]))].copy()

    # Panel 1: Các test có sự phân hóa rõ rệt giữa Sub 4, Sub 5, Sub 6
    pivot_pct = exact_df.pivot(index="file", columns="algo_id", values="opt_pct")
    diff_tests = pivot_pct[(pivot_pct["sub4"] < 100.0) | (pivot_pct["sub5"] < 100.0) | (pivot_pct["sub6"] < 100.0)].copy()
    diff_tests = diff_tests.sort_values("sub4")

    short_names = [Path(f).stem.replace("_with_cost", "").replace("_edge_", "_") for f in diff_tests.index]
    y = np.arange(len(short_names))
    h = 0.26

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.8, 5.5), dpi=300, gridspec_kw={"width_ratios": [1.55, 1.0]})
    fig.suptitle("Thí nghiệm 2: Đối chiếu chất lượng nghiệm Heuristic so với OPT tuyệt đối (22 test nhỏ)",
                 fontsize=13, fontweight="bold", y=0.98)

    ax1.barh(y + h, diff_tests["sub4"], h, label="Sub 4 — Greedy", color=COLORS["sub4"], alpha=0.9)
    ax1.barh(y,     diff_tests["sub5"], h, label="Sub 5 — Seq Knapsack", color=COLORS["sub5"], alpha=0.9)
    ax1.barh(y - h, diff_tests["sub6"], h, label="Sub 6 — Local Search", color=COLORS["sub6"], alpha=0.92)
    ax1.axvline(100.0, color="#0F172A", linestyle="--", linewidth=1.2, label="OPT tuyệt đối (100%)")
    ax1.set_yticks(y)
    ax1.set_yticklabels(short_names, fontsize=9)
    ax1.set_xlim(60, 108)
    ax1.set_xlabel("Tỷ lệ đạt được so với OPT (%)")
    ax1.set_title("Các test phân hóa rõ giữa 3 thuật toán Heuristic", fontweight="bold", pad=46)
    ax1.legend(loc="lower center", bbox_to_anchor=(0.5, 1.015), ncol=2, frameon=True, facecolor="white", fontsize=8.6)

    for idx_r, (_, row) in enumerate(diff_tests.iterrows()):
        ax1.text(row["sub6"] + 0.6, idx_r - h, f"{row['sub6']:.1f}%", va="center", fontsize=8,
                 fontweight="bold", color="#14532D")

    # Panel 2: Tổng hợp toàn bộ 22 test (Số test chạm 100% OPT & % Gap trung bình)
    algos = ["sub4", "sub5", "sub6"]
    algo_labels = ["Sub 4\nGreedy", "Sub 5\nSeq Knapsack", "Sub 6\nLocal Search"]
    opt_counts = []
    avg_gaps = []
    total_tests = exact_df["file"].nunique()
    for a in algos:
        sub = exact_df[exact_df["algo_id"] == a]
        opt_counts.append(int((sub["benefit"] == sub["OPT"]).sum()))
        avg_gaps.append(float(sub["gap_pct"].mean()))

    x2 = np.arange(3)
    bars = ax2.bar(x2, opt_counts, width=0.52, color=[COLORS[a] for a in algos], alpha=0.9)
    ax2.set_xticks(x2)
    ax2.set_xticklabels(algo_labels, fontweight="bold")
    ax2.set_ylim(0, total_tests + 4)
    ax2.set_ylabel(f"Số test đạt 100% OPT (trên {total_tests} test)")
    ax2.set_title("Tổng kết trên toàn bộ 22 test có OPT", fontweight="bold", pad=10)

    for rect, cnt, gap in zip(bars, opt_counts, avg_gaps):
        ax2.text(rect.get_x() + rect.get_width() / 2, cnt + 0.45,
                 f"{cnt}/{total_tests} OPT\n(Gap TB: {gap:.2f}%)",
                 ha="center", va="bottom", fontsize=9.2, fontweight="bold", color="#0F172A")

    plt.tight_layout(rect=[0, 0, 1, 0.94])
    out = CHARTS_DIR / "chart2_gap_vs_opt.png"
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print(f"  Saved {out.name}")


def plot_chart3_lq_sensitivity(df: pd.DataFrame):
    """Biểu đồ 3: Phân tích độ nhạy theo tỷ lệ chặn dưới LQ/UQ (0% -> 99%)."""
    sens_df = df[df["file"].str.contains("sens_lq")].copy()
    ratio_map = {
        "medium_09_100x20_sens_lq00.inp": 0,
        "medium_10_100x20_sens_lq50.inp": 50,
        "medium_11_100x20_sens_lq75.inp": 75,
        "medium_12_100x20_sens_lq88.inp": 88,
        "medium_13_100x20_sens_lq95.inp": 95,
        "medium_14_100x20_sens_lq99.inp": 99,
    }
    sens_df["ratio"] = sens_df["file"].map(lambda f: ratio_map[Path(f).name])
    sens_df = sens_df.sort_values("ratio")

    ratios = sorted(ratio_map.values())
    x = np.arange(len(ratios))
    x_labels = [f"{r}%" for r in ratios]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.5, 5.2), dpi=300)
    fig.suptitle("Thí nghiệm 3: Phân tích Độ nhạy theo độ chặt ràng buộc chặn dưới LQ / UQ (100 đơn × 20 xe)",
                 fontsize=13, fontweight="bold", y=0.98)

    # Panel 1: Lợi nhuận ròng theo mức LQ/UQ
    b_map = {}
    t_map = {}
    for aid, name, marker, ls in [
        ("sub4", "Sub 4 — Greedy", "o", "--"),
        ("sub5", "Sub 5 — Seq Knapsack DP", "s", "-."),
        ("sub6", "Sub 6 — Local Search", "^", "-"),
    ]:
        sub = sens_df[sens_df["algo_id"] == aid].sort_values("ratio")
        b_map[aid] = sub["benefit"].tolist()
        t_map[aid] = sub["trucks_used"].tolist()
        ax1.plot(x, b_map[aid], marker=marker, linestyle=ls, linewidth=2.4, markersize=7,
                 color=COLORS[aid], label=name)

    ax1.fill_between(x, b_map["sub4"], b_map["sub6"], color="#FCA5A5", alpha=0.22,
                     label="Khoảng lợi ích vượt trội (Sub 6 - Sub 4)")

    # Chú thích nổi bật tại 95% và 99%
    diff99 = b_map["sub6"][-1] - b_map["sub4"][-1]
    pct99 = 100.0 * diff99 / b_map["sub4"][-1]
    ax1.annotate(
        f"+{diff99} điểm (+{pct99:.1f}%)\nGreedy sụp đổ ở LQ=99%",
        xy=(x[-1], b_map["sub4"][-1]),
        xytext=(x[-2] - 1.35, b_map["sub4"][-1] + 220),
        arrowprops=dict(arrowstyle="->", color="#991B1B", lw=1.6),
        fontsize=9, fontweight="bold", color="#991B1B",
        bbox=dict(boxstyle="round,pad=0.35", fc="#FEF2F2", ec="#DC2626", lw=1.0),
    )

    for idx_pt in [0, 4, 5]:
        ax1.text(x[idx_pt], b_map["sub6"][idx_pt] + 85, f"{b_map['sub6'][idx_pt]}",
                 ha="center", fontsize=8.5, fontweight="bold", color="#14532D")
        if idx_pt == 4:
            ax1.text(x[idx_pt] - 0.18, b_map["sub4"][idx_pt] - 210, f"{b_map['sub4'][idx_pt]}",
                     ha="center", fontsize=8.5, fontweight="bold", color="#9A3412")
        elif idx_pt == 5:
            ax1.text(x[idx_pt], b_map["sub4"][idx_pt] - 200, f"{b_map['sub4'][idx_pt]}",
                     ha="center", fontsize=8.5, fontweight="bold", color="#9A3412")

    ax1.set_xticks(x)
    ax1.set_xticklabels(x_labels)
    ax1.set_ylim(2500, 5450)
    ax1.set_xlabel("Tỷ lệ tải trọng tối thiểu (LQ / UQ)")
    ax1.set_ylabel("Tổng lợi nhuận ròng (Benefit)")
    ax1.set_title("Biến thiên Lợi nhuận khi siết chặt ngưỡng LQ", fontweight="bold", pad=10)
    ax1.legend(loc="lower left", frameon=True, facecolor="white", fontsize=8.8)

    # Panel 2: Số xe mở hợp lệ (/20 xe)
    w = 0.26
    ax2.bar(x - w, t_map["sub4"], w, label="Sub 4 — Greedy", color=COLORS["sub4"], alpha=0.9)
    ax2.bar(x,     t_map["sub5"], w, label="Sub 5 — Seq Knapsack", color=COLORS["sub5"], alpha=0.9)
    ax2.bar(x + w, t_map["sub6"], w, label="Sub 6 — Local Search", color=COLORS["sub6"], alpha=0.92)
    ax2.set_xticks(x)
    ax2.set_xticklabels(x_labels)
    ax2.set_ylim(0, 23)
    ax2.set_xlabel("Tỷ lệ tải trọng tối thiểu (LQ / UQ)")
    ax2.set_ylabel("Số xe mở hợp lệ (trên tổng 20 xe)")
    ax2.set_title("Lý giải nguyên nhân: Số xe vận hành hợp lệ", fontweight="bold", pad=10)
    ax2.legend(loc="lower left", frameon=True, facecolor="white", fontsize=8.8)

    for i in [4, 5]:
        ax2.text(x[i] - w, t_map["sub4"][i] + 0.4, str(t_map["sub4"][i]),
                 ha="center", fontsize=8.5, fontweight="bold", color="#9A3412")
        ax2.text(x[i] + w, t_map["sub6"][i] + 0.4, str(t_map["sub6"][i]),
                 ha="center", fontsize=8.5, fontweight="bold", color="#14532D")

    plt.tight_layout(rect=[0, 0, 1, 0.94])
    out = CHARTS_DIR / "chart3_lq_sensitivity.png"
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print(f"  Saved {out.name}")


def plot_chart4_scalability_large(df: pd.DataFrame):
    """Biểu đồ 4: Khả năng mở rộng quy mô lớn (30x6 -> 1000x100) & 10 test chính thức Bài Hard."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13.8, 5.4), dpi=300)
    fig.suptitle("Thí nghiệm 4: Khả năng mở rộng Quy mô lớn (30×6 → 1000×100)",
                 fontsize=13, fontweight="bold", y=0.98)

    # Panel 1: Thời gian chạy (ms) từ 30x6 đến 1000x100
    scale_files = [
        ("02_medium/medium_01_30x6_normal.inp", "30×6"),
        ("02_medium/medium_03_50x10_normal.inp", "50×10"),
        ("02_medium/medium_15_100x20_tight_lq.inp", "100×20"),
        ("03_large/large_02_200x25_with_cost.inp", "200×25"),
        ("03_large/large_04_300x30_normal.inp", "300×30"),
        ("03_large/large_07_500x50_tight_lq.inp", "500×50"),
        ("03_large/large_08_700x70_mixed_eq.inp", "700×70"),
        ("03_large/large_13_1000x100_narrow_ref01.inp", "1000×100\n(biên hẹp)"),
        ("03_large/large_14_1000x100_tight_lq.inp", "1000×100\n(LQ gắt)"),
        ("03_large/large_15_1000x100_with_cost.inp", "1000×100\n(phí cao)"),
    ]

    x = np.arange(len(scale_files))
    x_lbls = [lbl for _, lbl in scale_files]
    max_t = 10.0
    for aid, name, marker in [
        ("sub4", "Greedy", "o"),
        ("sub5", "Seq Knapsack DP", "s"),
        ("sub6", "Local Search", "^"),
    ]:
        times = []
        for frel, _ in scale_files:
            val = df[(df["file"] == frel) & (df["algo_id"] == aid)]["time_ms"].iloc[0]
            times.append(val)
        max_t = max(max_t, max(times))
        ax1.plot(x, times, marker=marker, linewidth=2.2, markersize=6.5, color=COLORS[aid], label=name)
        if aid == "sub6":
            for idx_p in [5, 7, 9]:
                ax1.text(x[idx_p], times[idx_p] + max_t * 0.035, f"{times[idx_p]:.0f}ms",
                         ha="center", fontsize=8, fontweight="bold", color="#14532D")

    ax1.set_xticks(x)
    ax1.set_xticklabels(x_lbls, rotation=28, ha="right", fontsize=8.8)
    ax1.set_ylim(-max_t * 0.04, max_t * 1.18)
    ax1.set_ylabel("Thời gian thực thi (ms)")
    ax1.set_xlabel("Quy mô bài toán (N × K)")
    ax1.set_title("Tốc độ thực thi (Giới hạn đề bài: 10.000 ms)", fontweight="bold", pad=10)
    ax1.legend(loc="upper left", frameon=True, facecolor="white", fontsize=9)

    # Panel 2: Mức cải thiện lợi nhuận của Seq Knapsack & Local Search so với Greedy trên nhóm Cỡ lớn
    large_pick = [
        ("03_large/large_01_200x10_narrow_ref04.inp", "200×10"),
        ("03_large/large_04_300x30_normal.inp", "300×30"),
        ("03_large/large_05_500x50_high_cost.inp", "500×50\n(phí cao)"),
        ("03_large/large_08_700x70_mixed_eq.inp", "700×70\n(LQ=UQ)"),
        ("03_large/large_09_800x80_narrow_ref03.inp", "800×80"),
        ("03_large/large_10_900x90_narrow_ref02.inp", "900×90"),
        ("03_large/large_15_1000x100_with_cost.inp", "1000×100"),
    ]
    x2 = np.arange(len(large_pick))
    w = 0.34
    g5, g6 = [], []
    for frel, _ in large_pick:
        sub = df[df["file"] == frel].set_index("algo_id")
        b4 = sub.loc["sub4", "benefit"]
        g5.append(sub.loc["sub5", "benefit"] - b4)
        g6.append(sub.loc["sub6", "benefit"] - b4)

    ax2.bar(x2 - w / 2, g5, w, label="Seq Knapsack − Greedy", color=COLORS["sub5"], alpha=0.9)
    ax2.bar(x2 + w / 2, g6, w, label="Local Search − Greedy", color=COLORS["sub6"], alpha=0.92)
    ax2.set_xticks(x2)
    ax2.set_xticklabels([lbl for _, lbl in large_pick], fontsize=8.5)
    ax2.set_ylim(0, max(g6) * 1.2)
    ax2.set_ylabel("Lợi nhuận tăng thêm so với Greedy (+ điểm)")
    ax2.set_title("Mức cải thiện lợi nhuận trên các bài toán Quy mô lớn", fontweight="bold", pad=10)
    ax2.legend(loc="upper right", frameon=True, facecolor="white", fontsize=8.8)

    for i, val in enumerate(g6):
        ax2.text(x2[i] + w / 2, val + max(g6) * 0.02, f"+{val}", ha="center", va="bottom",
                 fontsize=8.2, fontweight="bold", color="#14532D")

    plt.tight_layout(rect=[0, 0, 1, 0.94])
    out = CHARTS_DIR / "chart4_scalability_large.png"
    fig.savefig(out, dpi=300)
    plt.close(fig)
    print(f"  Saved {out.name}")


def main():
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"Không tìm thấy {CSV_PATH}. Hãy chạy `scripts/run_benchmark.py` trước!")
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(CSV_PATH)
    print(f"Đang vẽ 4 biểu đồ từ {CSV_PATH} ({len(df)} dòng dữ liệu)...")
    plot_chart1_exact_pruning(df)
    plot_chart2_gap_vs_opt(df)
    plot_chart3_lq_sensitivity(df)
    plot_chart4_scalability_large(df)
    print(f"Hoàn tất! Đã lưu toàn bộ biểu đồ vào {CHARTS_DIR}")


if __name__ == "__main__":
    main()
