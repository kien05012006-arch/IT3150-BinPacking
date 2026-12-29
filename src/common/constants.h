#pragma once

// Hằng số kích thước mảng (đặt ngắn gọn, đồng bộ toàn dự án)
const int N = 1005;              // Tối đa 1000 đơn hàng
const int K = 105;               // Tối đa 100 xe tải
const int U = 2005;              // Tải trọng UQ tối đa (Test 08 Hard có UQ = 1194)
const int M = (1 << 16) + 5;     // Số trạng thái bitmask cho DP (N <= 16)
const int INF = 1e9 + 1;

// Ngưỡng rào an toàn cho demo / giao diện (tránh tràn RAM hoặc treo máy)
const int EXACT_N = 16;          // Giới hạn N cho Sub 2, Sub 3
const int EXACT_K = 6;           // Giới hạn K cho Sub 1, Sub 2, Sub 3
const int SUB1_N = 15;           // Giới hạn N cho Sub 1
const double TIMEOUT_MS = 10000.0; // Giới hạn 10 giây / test theo đề bài

// Tham số cấu hình Local Search (Sub 6)
const int PAIR_K = 25;           // k <= 25: duyệt hết mọi cặp xe (j1, j2)
const int PAIR_SPAN = 5;         // k > 25: ghép thêm tối đa 5 xe liền kề
