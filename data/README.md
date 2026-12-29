# Bộ 54 Testcase Benchmark — Project I (IT3150)

**Định dạng thống nhất cho tất cả 54 file `.inp`:**
- Dòng 1: `N K`
- `N` dòng tiếp theo: `w[i] p[i]`
- `K` dòng tiếp theo: `LQ[j] UQ[j] c[j]`

## Cấu trúc 3 nhóm theo quy mô `(N, K)`

| Thư mục | Quy mô | Số test | Thuật toán áp dụng |
| :--- | :---: | :---: | :--- |
| `01_small/` | `N ≤ 15, K ≤ 4` | **22** | Toàn bộ 6 thuật toán (Chính xác + Heuristic, có sẵn `OPT`) |
| `02_medium/` | `16 ≤ N ≤ 100` | **16** | Greedy, Sequential Knapsack, Local Search (gồm bộ độ nhạy `LQ 0%→99%`) |
| `03_large/` | `N > 100` (`200×10 → 1000×100`) | **16** | Greedy, Sequential Knapsack, Local Search (kịch trần quy mô lớn) |

## 1. `01_small/` — Nhóm Cỡ nhỏ (`N ≤ 15, K ≤ 4`, 22 tests)

| File | `N × K` | `OPT` | Greedy | Seq Knapsack | Local Search |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `small_01_5x2_basic.inp` | `5×2` | **11** | 11 | 11 | **11** |
| `small_02_5x2_narrow_ref06.inp` | `5×2` | **19** | 19 | 19 | **19** |
| `small_03_6x2_infeasible_lq.inp` | `6×2` | **0** | 0 | 0 | **0** |
| `small_04_7x2_unprofitable_cost.inp` | `7×2` | **0** | 0 | 0 | **0** |
| `small_05_8x3_exact_eq.inp` | `8×3` | **179** | 120 | 132 | **179** |
| `small_06_10x2_narrow_ref07.inp` | `10×2` | **48** | 48 | 48 | **48** |
| `small_07_10x3_normal.inp` | `10×3` | **434** | 434 | 434 | **434** |
| `small_08_10x3_tight_cost.inp` | `10×3` | **180** | 131 | 180 | **180** |
| `small_09_10x4_tight_ref04.inp` | `10×4` | **82** | 79 | 79 | **79** |
| `small_10_10x4_tight_ref05.inp` | `10×4` | **50** | 50 | 50 | **50** |
| `small_11_12x4_normal.inp` | `12×4` | **448** | 427 | 427 | **427** |
| `small_12_12x4_tight_ref01.inp` | `12×4` | **79** | 79 | 79 | **79** |
| `small_13_13x3_tight_ref03.inp` | `13×3` | **108** | 108 | 108 | **108** |
| `small_14_13x4_tight_lq.inp` | `13×4` | **548** | 548 | 548 | **548** |
| `small_15_14x4_high_cost.inp` | `14×4` | **216** | 209 | 211 | **216** |
| `small_16_14x4_zero_cost.inp` | `14×4` | **736** | 736 | 736 | **736** |
| `small_17_15x3_tight_ref02.inp` | `15×3` | **84** | 81 | 81 | **84** |
| `small_18_15x4_correlated.inp` | `15×4` | **427** | 427 | 427 | **427** |
| `small_19_15x4_heavy_items.inp` | `15×4` | **835** | 835 | 833 | **835** |
| `small_20_15x4_high_cost_trap.inp` | `15×4` | **186** | 186 | 182 | **186** |
| `small_21_15x4_standard.inp` | `15×4` | **709** | 709 | 709 | **709** |
| `small_22_15x4_ultra_tight.inp` | `15×4` | **566** | 516 | 566 | **566** |

## 2. `02_medium/` — Nhóm Cỡ vừa (`16 ≤ N ≤ 100`, 16 tests)

| File | `N × K` | `max UQ` | Greedy | Seq Knapsack | Local Search (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `medium_01_30x6_normal.inp` | `30×6` | 157 | 1126 | 1142 | **1142** (0.2) |
| `medium_02_50x3_narrow_ref10.inp` | `50×3` | 289 | 211 | 211 | **211** (0.2) |
| `medium_03_50x10_normal.inp` | `50×10` | 142 | 2424 | 2462 | **2462** (0.6) |
| `medium_04_60x12_narrow_cost.inp` | `60×12` | 229 | 1962 | 2079 | **2081** (0.8) |
| `medium_05_80x15_high_cost.inp` | `80×15` | 206 | 496 | 518 | **518** (3.5) |
| `medium_06_100x5_narrow_ref05.inp` | `100×5` | 676 | 981 | 982 | **983** (2.2) |
| `medium_07_100x20_correlated.inp` | `100×20` | 194 | 4031 | 4745 | **4745** (4.0) |
| `medium_08_100x20_high_cost.inp` | `100×20` | 139 | 2142 | 2186 | **2192** (7.8) |
| `medium_09_100x20_sens_lq00.inp` | `100×20` | 172 | 4955 | 5008 | **5012** (5.3) |
| `medium_10_100x20_sens_lq50.inp` | `100×20` | 172 | 4934 | 5008 | **5012** (4.8) |
| `medium_11_100x20_sens_lq75.inp` | `100×20` | 172 | 4934 | 5008 | **5012** (4.8) |
| `medium_12_100x20_sens_lq88.inp` | `100×20` | 172 | 4955 | 5008 | **5012** (5.3) |
| `medium_13_100x20_sens_lq95.inp` | `100×20` | 172 | 4181 | 5012 | **5012** (3.2) |
| `medium_14_100x20_sens_lq99.inp` | `100×20` | 172 | 3067 | 5011 | **5011** (3.1) |
| `medium_15_100x20_tight_lq.inp` | `100×20` | 179 | 5444 | 5454 | **5454** (2.1) |
| `medium_16_100x20_zero_cost.inp` | `100×20` | 239 | 5169 | 5187 | **5187** (4.4) |

## 3. `03_large/` — Nhóm Cỡ lớn (`N > 100`, 16 tests)

| File | `N × K` | `max UQ` | Greedy | Seq Knapsack | Local Search (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `large_01_200x10_narrow_ref04.inp` | `200×10` | 825 | 1802 | 1810 | **1810** (7.5) |
| `large_02_200x25_with_cost.inp` | `200×25` | 271 | 8874 | 8926 | **8926** (14.1) |
| `large_03_300x10_narrow_ref08.inp` | `300×10` | 1194 | 2699 | 2702 | **2702** (13.0) |
| `large_04_300x30_normal.inp` | `300×30` | 493 | 12408 | 12484 | **12485** (44.6) |
| `large_05_500x50_high_cost.inp` | `500×50` | 336 | 3032 | 3112 | **3112** (176.3) |
| `large_06_500x50_narrow_ref09.inp` | `500×50` | 434 | 4180 | 4217 | **4217** (60.7) |
| `large_07_500x50_tight_lq.inp` | `500×50` | 547 | 26589 | 26670 | **26670** (32.2) |
| `large_08_700x70_mixed_eq.inp` | `700×70` | 652 | 27201 | 27547 | **27547** (51.6) |
| `large_09_800x80_narrow_ref03.inp` | `800×80` | 466 | 6940 | 6981 | **6982** (245.2) |
| `large_10_900x90_narrow_ref02.inp` | `900×90` | 454 | 7729 | 7773 | **7774** (299.3) |
| `large_11_1000x50_heavy_uq1200.inp` | `1000×50` | 1400 | 53002 | 52995 | **53002** (80.0) |
| `large_12_1000x100_narrow_cost.inp` | `1000×100` | 499 | 24625 | 24734 | **24734** (129.3) |
| `large_13_1000x100_narrow_ref01.inp` | `1000×100` | 533 | 8319 | 8397 | **8398** (349.6) |
| `large_14_1000x100_tight_lq.inp` | `1000×100` | 549 | 48900 | 49018 | **49018** (157.1) |
| `large_15_1000x100_with_cost.inp` | `1000×100` | 650 | 48183 | 48382 | **48382** (215.3) |
| `large_16_1000x100_zero_cost.inp` | `1000×100` | 597 | 47042 | 47165 | **47165** (166.5) |
