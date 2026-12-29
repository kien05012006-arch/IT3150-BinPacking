# Bộ Test Demo Bảo vệ (IT3150 — Project I)

4 testcase nhỏ gọn được thiết kế riêng cho phần **Demo trực tiếp (2–3 phút trong tổng 5–7 phút bảo vệ)** trên giao diện web `FleetPack` (`./run_ui.sh` → `http://localhost:8501`, mục mặc định **🎯 Bộ Demo bảo vệ**).

| # | File | Quy mô | Greedy (Sub 4) | Seq Knapsack (Sub 5) | Local Search (Sub 6) | Exact OPT (Sub 1,2,3) | Mục đích trình diễn |
|---|---|---|---|---|---|---|---|
| 1 | `demo_01_5x2_trap_local_opt.inp` | `5×2` | **60** (1 xe) | **60** (1 xe) | **60** (1 xe) | **100** (2 xe) | Nhẩm mắt 5 giây: cả 3 heuristic đều sập bẫy tham lam xe 2 (`#2+#4`), làm xe 1 không đủ `LQ=12`. |
| 2 | `demo_02_5x2_tight_lq_eq_uq.inp` | `5×2` | **30** (1 xe) | **65** (1 xe) | **65** (1 xe) | **90** (2 xe) | Biên siêu chặt `LQ = UQ = 13`: Exact lấp đầy **100%** cả 2 thùng xe (`13/13` và `10/10`). |
| 3 | `demo_03_7x3_four_tier_gap.inp` | `7×3` | **60** (2 xe) | **80** (2 xe) | **85** (2 xe) | **100** (3 xe) | Bậc thang tiến hóa **4 tầng tách biệt hoàn toàn**: `60 < 80 < 85 < 100`. |
| 4 | `demo_04_14x4_bnb_pruning.inp` | `14×4` | **209** (0.01ms) | **211** (0.02ms) | **216 = OPT** (0.03ms) | **216** (BnB 13ms / DP 15ms / Sub1 >3000ms) | Cắt nhánh BnB giảm >185× nút duyệt so với Backtracking; Local Search đạt đúng OPT nhanh hơn Exact ~500×. |
