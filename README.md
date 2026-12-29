# BinPacking — Tối ưu hóa Phân bổ Đơn hàng vào Đội xe vận tải (IT3150 – Project I)

Đồ án I học phần **IT3150** — Trường Công nghệ Thông tin và Truyền thông, Đại học Bách khoa Hà Nội.
Giải quyết bài toán **Bin Packing mở rộng** có ràng buộc khoảng tải trọng `[LQ, UQ]` và chi phí vận hành cố định `c_j` nhằm cực đại hóa tổng lợi nhuận ròng (*Max Benefit*).

- **Sinh viên thực hiện:** Nguyễn Trung Kiên — 202416250 (Khoa học máy tính 05 – K69)
- **Giảng viên hướng dẫn:** Bùi Quốc Trung
- **Học kỳ:** 2026.1

## Cấu trúc thư mục

```text
BinPacking/
├── Makefile                        # Biên dịch lõi C++17 -O2 -> build/solver
├── run_ui.sh                       # Khởi chạy nhanh giao diện Web Demo (http://localhost:8501)
├── README.md                       # Tài liệu hướng dẫn sử dụng
├── src/
│   ├── main.cpp                    # CLI thống nhất (--algo, --input, --json, --timeout)
│   ├── common/
│   │   ├── constants.h             # Hằng số kích thước (N, K, U, M, INF, PAIR_K, PAIR_SPAN)
│   │   ├── types.h / types.cpp     # Trạng thái dùng chung, check_ans(), print_ans()
│   │   ├── io.h / io.cpp           # Đọc .inp, xuất bảng văn bản / JSON
│   │   └── verify.h / verify.cpp   # Bộ kiểm chứng độc lập ràng buộc [LQ, UQ]
│   └── solvers/
│       ├── solver.h / registry.cpp
│       ├── sub1_backtrack.cpp      # Subtask 1: Quay lui cơ bản (Backtracking)
│       ├── sub2_bnb.cpp            # Subtask 2: Nhánh cận (Fractional Knapsack UB + LQ Pruning)
│       ├── sub3_dp_bitmask.cpp     # Subtask 2: Quy hoạch động Bitmask O(K·3^N)
│       ├── sub4_greedy.cpp         # Subtask 3: Tham lam đa chiến lược + LQ Repair
│       ├── sub5_seq_knapsack.cpp   # Subtask 3: Balo 0/1 tuần tự (4 thứ tự xe)
│       └── sub6_local_search.cpp   # Subtask 3: Tìm kiếm cục bộ 3 tầng (VND + Repack)
├── data/
│   ├── 01_small/                   # 22 test cỡ nhỏ (N ≤ 15, K ≤ 4 — có chuẩn OPT)
│   ├── 02_medium/                  # 16 test cỡ vừa (16 ≤ N ≤ 100 — độ nhạy LQ/UQ 0%→99%)
│   ├── 03_large/                   # 16 test cỡ lớn (200×10 → 1000×100)
│   ├── demo/                       # 4 kịch bản Demo bảo vệ trực quan
│   └── manifest.csv                # Danh mục 54 test benchmark
├── scripts/
│   ├── run_benchmark.py            # Thực nghiệm tự động 6 thuật toán trên 54 test
│   └── plot_charts.py              # Vẽ 4 biểu đồ thực nghiệm 300 DPI
├── results/
│   ├── benchmark_full.csv          # Kết quả chi tiết 228 lượt chạy (100% hợp lệ)
│   ├── summary.md                  # Báo cáo tổng hợp số liệu thực nghiệm
│   └── charts/                     # 4 biểu đồ PNG
└── ui/                             # Ứng dụng Web trực quan hóa BinPacking
    ├── server.py                   # HTTP server Python kết nối trực tiếp ./build/solver
    └── index.html / style.css / app.js
```

## Hướng dẫn chạy nhanh

1. **Biên dịch và kiểm thử lõi C++17:**
   ```bash
   make && make test
   ```
2. **Chạy thử qua dòng lệnh (CLI):**
   ```bash
   ./build/solver --algo all --input data/demo/demo_01_5x2_trap_local_opt.inp
   ./build/solver --algo sub6 --input data/03_large/large_15_1000x100_with_cost.inp
   ```
3. **Mở giao diện Web Demo trực quan:**
   ```bash
   ./run_ui.sh
   # Truy cập http://localhost:8501
   ```
4. **Chạy lại toàn bộ thực nghiệm 54 test & vẽ 4 biểu đồ:**
   ```bash
   python3 scripts/run_benchmark.py
   python3 scripts/plot_charts.py
   ```
