/* ============================================================================
 * FleetPack — Giao diện trực quan hóa Phân bổ Đơn hàng Đội xe [LQ, UQ]
 * ============================================================================ */

const ORDER_COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899",
  "#06b6d4", "#84cc16", "#f97316", "#6366f1", "#14b8a6",
  "#eab308", "#a855f7", "#0ea5e9", "#22c55e", "#f43f5e",
];

const ALGO_NAMES = {
  sub1: "Quay lui cơ bản (Backtracking)",
  sub2: "Nhánh cận (Branch & Bound)",
  sub3: "Quy hoạch động trạng thái (DP Bitmask)",
  sub4: "Tham lam đa chiến lược (Greedy)",
  sub5: "Balo 0/1 tuần tự (Sequential Knapsack)",
  sub6: "Tìm kiếm cục bộ (Local Search)",
};

function getScaleGroup(n, k) {
  if (n <= 15 && k <= 4) return "small";
  if (n <= 100) return "medium";
  return "large";
}

function describeTest(row) {
  const name = row.file.split("/").pop().replace(/\.inp$/, "");
  const hasCost = row.has_cost === "1";
  let tag = hasCost ? "Có chi phí c" : "Không phí xe (c=0)";
  if (name.includes("trap_local_opt")) tag = "Bẫy cực trị địa phương";
  else if (name.includes("tight_lq_eq_uq")) tag = "Biên chặt LQ = UQ";
  else if (name.includes("four_tier_gap")) tag = "Phân tầng 4 cấp thuật toán";
  else if (name.includes("bnb_pruning")) tag = "Cắt nhánh BnB & tốc độ LS";
  else if (name.includes("basic")) tag = "Ví dụ cơ bản";
  else if (name.includes("infeasible_lq")) tag = "Biên không khả thi";
  else if (name.includes("unprofitable_cost")) tag = "Biên chi phí lỗ";
  else if (name.includes("exact_eq")) tag = "Biên chặt LQ = UQ";
  else if (name.includes("ultra_tight")) tag = "Biên siêu chặt";
  else if (name.includes("mixed_eq")) tag = "Hỗn hợp LQ = UQ";
  else if (name.includes("high_cost")) tag = "Chi phí xe cao";
  else if (name.includes("tight_lq") || name.includes("tight_cost") || name.includes("tight_ref")) tag = "Biên LQ gắt";
  else if (name.includes("narrow_")) tag = "Biên hẹp có phí c";
  else if (name.includes("correlated")) tag = "Tương quan p ≈ 2w";
  else if (name.includes("heavy_items") || name.includes("heavy_uq")) tag = "Tải trọng lớn";
  else if (name.includes("sens_lq00")) tag = "Ngưỡng LQ = 0%";
  else if (name.includes("sens_lq50")) tag = "Ngưỡng LQ = 50%";
  else if (name.includes("sens_lq75")) tag = "Ngưỡng LQ = 75%";
  else if (name.includes("sens_lq88")) tag = "Ngưỡng LQ = 88%";
  else if (name.includes("sens_lq95")) tag = "Ngưỡng LQ = 95%";
  else if (name.includes("sens_lq99")) tag = "Ngưỡng LQ = 99%";
  else if (name.includes("normal") || name.includes("standard")) tag = "Phân bố chuẩn";
  return `${row.N} đơn × ${row.K} xe — ${tag}`;
}

const ORDER_PAGE_SIZE = 48;
const TRUCK_PAGE_SIZE = 14;

const state = {
  mode: "design",
  instanceName: "small_01_5x2_basic.inp",
  orders: [],
  trucks: [],
  allTests: [],

  simResult: null,
  simSteps: [],
  stepIndex: 0,
  activeOrderId: null,
  timerId: null,
  paused: false,

  orderFilter: "all",
  truckFilter: "all",
  orderSortByW: false,
  orderPage: 1,
  truckPage: 1,
};

function el(id) {
  return document.getElementById(id);
}

function itemColor(id) {
  return ORDER_COLORS[(id - 1) % ORDER_COLORS.length];
}

// ============================================================================
// SVG CHẤT LƯỢNG CAO CHO BÁNH XE & ĐẦU KÉO XE TẢI
// ============================================================================
function wheelSvg() {
  return `
    <svg class="wheel-svg" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="12.5" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
      <circle cx="14" cy="14" r="7.2" fill="#94a3b8" stroke="#475569" stroke-width="1.2"/>
      <circle cx="14" cy="14" r="3" fill="#1e293b"/>
      <circle cx="14" cy="9.2" r="1" fill="#334155"/>
      <circle cx="14" cy="18.8" r="1" fill="#334155"/>
      <circle cx="9.2" cy="14" r="1" fill="#334155"/>
      <circle cx="18.8" cy="14" r="1" fill="#334155"/>
    </svg>`;
}

function truckCabSvg(status) {
  let body1 = "#475569", body2 = "#334155", stroke = "#64748b", lightOn = false;
  if (status === "active") {
    body1 = "#10b981"; body2 = "#047857"; stroke = "#34d399"; lightOn = true;
  } else if (status === "under") {
    body1 = "#f59e0b"; body2 = "#b45309"; stroke = "#fbbf24"; lightOn = true;
  }
  const uid = `cab_${status}_${Math.random().toString(36).slice(2, 7)}`;
  const beam = lightOn
    ? `<polygon points="75,38 98,30 98,50 75,45" fill="rgba(253,224,71,0.22)" />`
    : "";
  const headlamp = lightOn ? "#fef08a" : "#64748b";

  return `
    <svg class="cab-svg" viewBox="0 0 88 70" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${body1}"/>
          <stop offset="100%" stop-color="${body2}"/>
        </linearGradient>
      </defs>
      ${beam}
      <!-- Ống xả đứng phía sau cabin -->
      <rect x="2" y="6" width="4" height="36" rx="2" fill="#64748b"/>
      <rect x="1.5" y="4" width="5" height="4" rx="1.5" fill="#94a3b8"/>
      <!-- Khung gầm đầu kéo -->
      <rect x="0" y="47" width="76" height="7" rx="2" fill="#334155"/>
      <!-- Thân cabin khí động học -->
      <path d="M 8 10 Q 8 5 14 5 L 40 5 Q 48 5 52 13 L 61 25 L 72 28 Q 76 29 76 35 L 76 49 L 8 49 Z"
            fill="url(#${uid})" stroke="${stroke}" stroke-width="1.6"/>
      <!-- Kính chắn gió nghiêng -->
      <path d="M 35 10 L 45 10 Q 49 10 52 15 L 57 24 L 35 24 Z"
            fill="#bae6fd" fill-opacity="0.88" stroke="#0f172a" stroke-width="1"/>
      <!-- Ánh sáng phản chiếu trên kính -->
      <path d="M 38 12 L 43 12 L 47 22 L 42 22 Z" fill="#ffffff" fill-opacity="0.35"/>
      <!-- Cửa kính phụ -->
      <rect x="13" y="10" width="18" height="14" rx="2.5" fill="#93c5fd" fill-opacity="0.65" stroke="#0f172a" stroke-width="1"/>
      <!-- Tay nắm cửa & đường gân -->
      <rect x="24" y="29" width="6" height="2" rx="1" fill="#0f172a" fill-opacity="0.6"/>
      <!-- Lưới tản nhiệt -->
      <rect x="65" y="31" width="9" height="10" rx="1.5" fill="#0f172a" fill-opacity="0.55"/>
      <line x1="66.5" y1="34" x2="72.5" y2="34" stroke="#94a3b8" stroke-width="1"/>
      <line x1="66.5" y1="37" x2="72.5" y2="37" stroke="#94a3b8" stroke-width="1"/>
      <line x1="66.5" y1="40" x2="72.5" y2="40" stroke="#94a3b8" stroke-width="1"/>
      <!-- Đèn pha -->
      <rect x="71" y="42" width="5" height="4" rx="1" fill="${headlamp}"/>
      <!-- Cản trước -->
      <rect x="72" y="47" width="7" height="5" rx="1.5" fill="#94a3b8"/>
      <!-- Bánh xe lái phía trước -->
      <circle cx="52" cy="56" r="12.5" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
      <circle cx="52" cy="56" r="7.2" fill="#94a3b8" stroke="#475569" stroke-width="1.2"/>
      <circle cx="52" cy="56" r="3" fill="#1e293b"/>
    </svg>`;
}

// ============================================================================
// PARSE & FORMAT DỮ LIỆU ĐẦU VÀO
// ============================================================================
function parseInpText(text) {
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Dữ liệu đầu vào trống.");
  const [n, k] = lines[0].split(/\s+/).map(Number);
  if (!Number.isInteger(n) || !Number.isInteger(k) || n <= 0 || k <= 0) {
    throw new Error("Dòng 1 phải là 2 số nguyên dương N K.");
  }
  if (lines.length < 1 + n + k) {
    throw new Error(`Thiếu dòng dữ liệu: cần ${1 + n + k} dòng, hiện có ${lines.length}.`);
  }
  const orders = [];
  for (let i = 1; i <= n; i++) {
    const [w, p] = lines[i].split(/\s+/).map(Number);
    if (!Number.isFinite(w) || !Number.isFinite(p) || w <= 0 || p < 0) {
      throw new Error(`Đơn #${i} không hợp lệ (w > 0, p >= 0).`);
    }
    orders.push({ id: i, w: Math.round(w), p: Math.round(p) });
  }
  const trucks = [];
  for (let j = 1; j <= k; j++) {
    const parts = lines[n + j].split(/\s+/).map(Number);
    const lq = parts[0], uq = parts[1], c = parts.length >= 3 ? parts[2] : 0;
    if (!Number.isFinite(lq) || !Number.isFinite(uq) || !Number.isFinite(c) || lq < 0 || uq < lq || c < 0) {
      throw new Error(`Xe #${j} không hợp lệ (0 <= LQ <= UQ, c >= 0).`);
    }
    trucks.push({ id: j, lq: Math.round(lq), uq: Math.round(uq), c: Math.round(c) });
  }
  return { orders, trucks };
}

function formatInpText(orders, trucks) {
  const lines = [`${orders.length} ${trucks.length}`];
  for (const o of orders) lines.push(`${o.w} ${o.p}`);
  for (const t of trucks) lines.push(`${t.lq} ${t.uq} ${t.c}`);
  return lines.join("\n") + "\n";
}

// ============================================================================
// CHUYỂN CHẾ ĐỘ (THIẾT KẾ <-> MÔ PHỎNG)
// ============================================================================
function setMode(newMode) {
  state.mode = newMode;
  el("btnModeDesign").classList.toggle("active", newMode === "design");
  el("btnModeSim").classList.toggle("active", newMode === "simulation");
  el("designTools").classList.toggle("hidden", newMode !== "design");
  el("simTools").classList.toggle("hidden", newMode !== "simulation");

  const isSim = newMode === "simulation";
  el("selOrderFilter").classList.toggle("hidden", !isSim);
  el("selTruckFilter").classList.toggle("hidden", !isSim);

  if (!isSim) {
    stopAnimation();
    state.simResult = null;
    state.simSteps = [];
    state.stepIndex = 0;
    state.activeOrderId = null;
    el("liveSummaryInline").classList.add("hidden");
  }
  updateSimButtons();
  renderAll();
}

function updateSimButtons() {
  const hasSim = state.simResult && state.simResult.status !== "SKIPPED";
  const done = hasSim && state.stepIndex >= state.simSteps.length;

  el("btnPause").disabled = !hasSim || done;
  el("btnPause").textContent = state.paused ? "▶" : "⏸";
  el("btnStep").disabled = !hasSim || done;
  el("btnResetSim").disabled = !hasSim;
  el("btnShowSummary").disabled = !state.simResult;
}

// ============================================================================
// NẠP DANH SÁCH 54 TEST THEO 3 NHÓM QUY MÔ (N, K)
// ============================================================================
const FALLBACK_DEMO_TESTS = [
  { file: "demo/demo_01_5x2_trap_local_opt.inp", category: "demo", N: "5", K: "2", has_cost: "1" },
  { file: "demo/demo_02_5x2_tight_lq_eq_uq.inp", category: "demo", N: "5", K: "2", has_cost: "1" },
  { file: "demo/demo_03_7x3_four_tier_gap.inp", category: "demo", N: "7", K: "3", has_cost: "1" },
  { file: "demo/demo_04_14x4_bnb_pruning.inp", category: "demo", N: "14", K: "4", has_cost: "1" },
];

async function initPresets() {
  const res = await fetch("/api/tests");
  const data = await res.json();
  const rawTests = [...(data.tests || [])];
  const hasServerDemo = rawTests.some(
    (r) => r.category === "demo" || String(r.file || "").startsWith("demo/")
  );
  if (!hasServerDemo) {
    rawTests.unshift(...FALLBACK_DEMO_TESTS);
  }

  state.allTests = rawTests.map((r) => ({
    ...r,
    nNum: Number(r.N),
    kNum: Number(r.K),
    group: r.category === "demo" || String(r.file || "").startsWith("demo/")
      ? "demo"
      : getScaleGroup(Number(r.N), Number(r.K)),
    label: describeTest(r),
  }));

  state.allTests.sort((a, b) => {
    if (a.group === "demo" && b.group === "demo") return a.file.localeCompare(b.file);
    return a.nNum - b.nNum || a.kNum - b.kNum || a.label.localeCompare(b.label);
  });

  const counts = { demo: 0, small: 0, medium: 0, large: 0 };
  for (const t of state.allTests) counts[t.group]++;
  el("selScale").innerHTML = `
    <option value="demo">🎯 Demo (${counts.demo} test)</option>
    <option value="small">Cỡ nhỏ: N ≤ 15, K ≤ 4 (${counts.small} test)</option>
    <option value="medium">Cỡ vừa: 16 ≤ N ≤ 100 (${counts.medium} test)</option>
    <option value="large">Cỡ lớn: N &gt; 100 (${counts.large} test)</option>
  `;

  el("selScale").addEventListener("change", () => populateScaleTests(el("selScale").value, true));
  el("selTest").addEventListener("change", () => loadPresetFile(el("selTest").value));

  const defaultGroup = counts.demo > 0 ? "demo" : "small";
  el("selScale").value = defaultGroup;
  populateScaleTests(defaultGroup, false);
  const defaultFile = counts.demo > 0
    ? "demo/demo_01_5x2_trap_local_opt.inp"
    : "01_small/small_01_5x2_basic.inp";
  if (state.allTests.some((t) => t.file === defaultFile)) {
    el("selTest").value = defaultFile;
    await loadPresetFile(defaultFile);
  } else if (state.allTests.length > 0) {
    await loadPresetFile(state.allTests[0].file);
  }
}

function populateScaleTests(group, autoLoadFirst) {
  const items = state.allTests.filter((t) => t.group === group);
  el("selTest").innerHTML = items
    .map((t, idx) => `<option value="${t.file}">#${idx + 1} · ${t.label}</option>`)
    .join("");
  if (autoLoadFirst && items.length > 0) loadPresetFile(items[0].file);
}

async function loadPresetFile(relFile) {
  const res = await fetch(`/api/test-content?file=${encodeURIComponent(relFile)}`);
  const data = await res.json();
  if (data.error) return alert(data.error);
  const parsed = parseInpText(data.content);
  state.orders = parsed.orders;
  state.trucks = parsed.trucks;
  state.instanceName = relFile.split("/").pop();
  resetSimState();
  renderAll();
}

function resetSimState() {
  stopAnimation();
  state.simResult = null;
  state.simSteps = [];
  state.stepIndex = 0;
  state.activeOrderId = null;
  state.orderPage = 1;
  state.truckPage = 1;
  state.orderFilter = "all";
  state.truckFilter = "all";
  el("selOrderFilter").value = "all";
  el("selTruckFilter").value = "all";
  el("liveSummaryInline").classList.add("hidden");
  updateSimButtons();
}

// ============================================================================
// TRẠNG THÁI XẾP HÀNG HIỆN TẠI
// ============================================================================
function getCurrentPlacement() {
  const orderToTruck = new Map();
  const truckOrders = new Map();
  for (const t of state.trucks) truckOrders.set(t.id, []);

  for (let i = 0; i < state.stepIndex && i < state.simSteps.length; i++) {
    const st = state.simSteps[i];
    orderToTruck.set(st.orderId, st.truckId);
    if (truckOrders.has(st.truckId)) truckOrders.get(st.truckId).push(st.orderId);
  }
  return { orderToTruck, truckOrders };
}

function renderAll() {
  renderLiveBadge();
  renderOrders();
  renderTrucks();
}

function renderLiveBadge() {
  const badge = el("liveSummaryInline");
  if (state.mode !== "simulation" || !state.simResult) {
    badge.classList.add("hidden");
    return;
  }
  badge.classList.remove("hidden");
  if (state.simResult.status === "SKIPPED") {
    badge.style.color = "var(--warning)";
    badge.textContent = "Quá giới hạn cỡ nhỏ — hãy chọn Greedy / Knapsack / Local Search";
    return;
  }
  badge.style.color = "var(--success)";
  const { truckOrders } = getCurrentPlacement();
  const orderMap = new Map(state.orders.map((o) => [o.id, o]));
  let liveBen = 0;
  for (const t of state.trucks) {
    const oids = truckOrders.get(t.id) || [];
    const load = oids.reduce((a, oid) => a + (orderMap.get(oid)?.w || 0), 0);
    const rev = oids.reduce((a, oid) => a + (orderMap.get(oid)?.p || 0), 0);
    if (load >= t.lq && load <= t.uq && load > 0) liveBen += rev - t.c;
  }
  badge.textContent = `Lợi nhuận: +${liveBen.toLocaleString()}  •  ${state.simResult.time_ms.toFixed(2)} ms`;
}

// ============================================================================
// RENDER HỘP HÀNG 3D (KHO ĐƠN HÀNG)
// ============================================================================
function renderOrders() {
  const { orderToTruck } = getCurrentPlacement();
  const isDesign = state.mode === "design";
  const hasSim = state.mode === "simulation" && state.simResult && state.simResult.status !== "SKIPPED";

  let list = [...state.orders];
  if (hasSim) {
    if (state.orderFilter === "served") list = list.filter((o) => orderToTruck.has(o.id));
    if (state.orderFilter === "unserved") list = list.filter((o) => !orderToTruck.has(o.id));
  }
  if (state.orderSortByW) {
    list.sort((a, b) => b.w - a.w || b.p - a.p || a.id - b.id);
  }

  el("orderCountBadge").textContent = `${list.length}`;
  const maxW = Math.max(1, ...state.orders.map((o) => o.w));

  const totalPages = Math.max(1, Math.ceil(list.length / ORDER_PAGE_SIZE));
  if (state.orderPage > totalPages) state.orderPage = totalPages;
  const slice = list.slice((state.orderPage - 1) * ORDER_PAGE_SIZE, state.orderPage * ORDER_PAGE_SIZE);

  const box = el("orderList");
  box.innerHTML = slice.map((o) => {
    const assignedTruck = orderToTruck.get(o.id);
    const isServed = assignedTruck !== undefined;
    const isAnim = state.activeOrderId === o.id;
    const cls = ["crate-card", isServed ? "served" : "", isAnim ? "active-anim" : ""].join(" ");
    const wPct = Math.max(12, Math.round((100 * o.w) / maxW));

    const lidRight = isDesign
      ? `<button class="mini-del" title="Xóa" data-del-order="${o.id}">✕</button>`
      : isServed
        ? `<span class="crate-stamp">✓ Xe #${assignedTruck}</span>`
        : "";

    const fields = isDesign
      ? `
        <label class="mini-field" title="Khối lượng w"><span class="tag-w">W</span><input type="number" min="1" max="1000" value="${o.w}" data-edit-order="${o.id}" data-field="w" /></label>
        <label class="mini-field" title="Giá cước p"><span class="tag-p">P</span><input type="number" min="0" max="10000" value="${o.p}" data-edit-order="${o.id}" data-field="p" /></label>`
      : `
        <div class="mini-field" title="Khối lượng w"><span class="tag-w">W</span><b>${o.w}</b></div>
        <div class="mini-field" title="Giá cước p"><span class="tag-p">P</span><b>${o.p}</b></div>`;

    return `
      <div class="${cls}" style="--crate-color:${itemColor(o.id)}">
        <div class="crate-lid">
          <span class="crate-id">Đơn #${o.id}</span>
          ${lidRight}
        </div>
        <div class="crate-body">
          <div class="crate-fields">${fields}</div>
          <div class="crate-weight-bar" title="Tỷ trọng khối lượng: ${o.w}/${maxW}">
            <div class="crate-weight-fill" style="width:${wPct}%"></div>
          </div>
        </div>
      </div>`;
  }).join("");

  if (isDesign) {
    box.querySelectorAll("input[data-edit-order]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const oid = Number(inp.dataset.editOrder);
        const field = inp.dataset.field;
        const val = Math.max(field === "w" ? 1 : 0, Math.round(Number(inp.value) || 1));
        const obj = state.orders.find((x) => x.id === oid);
        if (obj) { obj[field] = val; renderAll(); }
      });
    });
    box.querySelectorAll("button[data-del-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.orders.length <= 1) return;
        const oid = Number(btn.dataset.delOrder);
        state.orders = state.orders.filter((x) => x.id !== oid).map((x, idx) => ({ ...x, id: idx + 1 }));
        renderAll();
      });
    });
  }

  renderPager("orderPager", state.orderPage, totalPages, (p) => {
    state.orderPage = p;
    renderOrders();
  });
}

// ============================================================================
// RENDER ĐỘI XE TẢI CONTAINER (SVG ĐẦU KÉO + THÙNG SÓNG + BÁNH ĐÔI)
// ============================================================================
function renderTrucks() {
  const { truckOrders } = getCurrentPlacement();
  const orderMap = new Map(state.orders.map((o) => [o.id, o]));
  const isDesign = state.mode === "design";

  let list = state.trucks.map((t) => {
    const oids = truckOrders.get(t.id) || [];
    const load = oids.reduce((a, oid) => a + (orderMap.get(oid)?.w || 0), 0);
    const rev = oids.reduce((a, oid) => a + (orderMap.get(oid)?.p || 0), 0);
    let status = "idle";
    if (load > 0 && load < t.lq) status = "under";
    else if (load >= t.lq && load <= t.uq && load > 0) status = "active";
    return { t, oids, load, rev, net: load > 0 ? rev - t.c : 0, status };
  });

  if (state.mode === "simulation") {
    if (state.truckFilter === "active") list = list.filter((x) => x.status === "active");
    if (state.truckFilter === "idle") list = list.filter((x) => x.status === "idle");
  }

  el("truckCountBadge").textContent = `${list.length}`;

  const totalPages = Math.max(1, Math.ceil(list.length / TRUCK_PAGE_SIZE));
  if (state.truckPage > totalPages) state.truckPage = totalPages;
  const slice = list.slice((state.truckPage - 1) * TRUCK_PAGE_SIZE, state.truckPage * TRUCK_PAGE_SIZE);

  const box = el("truckList");
  if (slice.length === 0) {
    box.innerHTML = `<div style="padding:36px;text-align:center;color:var(--text-muted)">Không có xe phù hợp bộ lọc.</div>`;
  } else {
    box.innerHTML = slice.map(({ t, oids, load, rev, net, status }) => {
      const lqPct = t.uq > 0 ? Math.min(100, (100 * t.lq) / t.uq) : 0;
      const zoneW = Math.max(0, 100 - lqPct);

      let badge = `<span class="truck-status-badge badge-idle">Nghỉ</span>`;
      if (status === "active") badge = `<span class="truck-status-badge badge-active">✓ Xuất bến</span>`;
      if (status === "under")  badge = `<span class="truck-status-badge badge-under">Chưa đủ LQ</span>`;

      const params = isDesign
        ? `
          <div class="truck-params">
            <label class="mini-field"><span>LQ</span><input type="number" min="0" max="1999" value="${t.lq}" data-edit-truck="${t.id}" data-field="lq" /></label>
            <label class="mini-field"><span>UQ</span><input type="number" min="1" max="1999" value="${t.uq}" data-edit-truck="${t.id}" data-field="uq" /></label>
            <label class="mini-field"><span>Phí</span><input type="number" min="0" max="10000" value="${t.c}" data-edit-truck="${t.id}" data-field="c" /></label>
            <button class="mini-del" title="Xóa xe" data-del-truck="${t.id}">✕</button>
          </div>`
        : `<div class="truck-params">Tải [${t.lq}, ${t.uq}] &middot; Phí ${t.c}</div>`;

      const blocks = oids.map((oid) => {
        const o = orderMap.get(oid);
        if (!o) return "";
        const wPct = (100 * o.w) / t.uq;
        let inner = "";
        if (wPct >= 10) inner = `<span>#${o.id}</span><span class="cargo-sub">w=${o.w}</span>`;
        else if (wPct >= 5) inner = `<span>#${o.id}</span>`;
        return `<div class="cargo-block" style="width:${wPct.toFixed(3)}%; --blk-color:${itemColor(o.id)}" title="Đơn #${o.id} | Khối lượng w=${o.w} | Giá cước p=${o.p}">${inner}</div>`;
      }).join("");

      const emptyTxt = oids.length === 0
        ? `<div class="empty-container-text">${isDesign ? "Thùng xe trống" : "Xe nghỉ — không xuất bến"}</div>`
        : "";

      const footRight = status === "active"
        ? `Thu ${rev} − Phí ${t.c} = <span class="net-pos">+${net}</span>`
        : status === "under"
          ? `Cần thêm ${t.lq - load} để đạt LQ`
          : `<span class="net-zero">Lời: 0</span>`;

      return `
        <div class="truck-card status-${status}">
          <div class="truck-head">
            <div class="truck-title">
              <span>Xe #${t.id}</span>
              ${!isDesign ? badge : ""}
            </div>
            ${params}
          </div>

          <div class="truck-scene">
            <div class="truck-rig">
              <div class="trailer-col">
                <div class="lq-flag" style="left:${Math.min(94, Math.max(6, lqPct)).toFixed(1)}%">LQ ${t.lq}</div>
                <div class="tail-light"></div>
                <div class="truck-container">
                  <div class="valid-zone" style="left:${lqPct.toFixed(2)}%; width:${zoneW.toFixed(2)}%"></div>
                  <div class="cargo-layer">${blocks}</div>
                  ${emptyTxt}
                </div>
                <div class="trailer-chassis"></div>
                <div class="trailer-undercarriage">
                  <div class="axle-pair">${wheelSvg()}${wheelSvg()}</div>
                  <div class="side-guard" aria-hidden="true"></div>
                  <div class="axle-pair">${wheelSvg()}</div>
                </div>
              </div>
              <div class="hitch-connector"></div>
              <div class="cab-col">
                ${truckCabSvg(status)}
              </div>
            </div>
            <div class="road-line"></div>
          </div>

          <div class="truck-foot">
            <span>Tải trọng: <b>${load} / ${t.uq}</b> (${t.uq > 0 ? Math.round((100 * load) / t.uq) : 0}%)</span>
            <span>${footRight}</span>
          </div>
        </div>`;
    }).join("");
  }

  if (isDesign) {
    box.querySelectorAll("input[data-edit-truck]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const tid = Number(inp.dataset.editTruck);
        const field = inp.dataset.field;
        const val = Math.max(0, Math.round(Number(inp.value) || 0));
        const obj = state.trucks.find((x) => x.id === tid);
        if (obj) {
          obj[field] = val;
          if (obj.lq > obj.uq) obj.uq = obj.lq;
          renderAll();
        }
      });
    });
    box.querySelectorAll("button[data-del-truck]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.trucks.length <= 1) return;
        const tid = Number(btn.dataset.delTruck);
        state.trucks = state.trucks.filter((x) => x.id !== tid).map((x, idx) => ({ ...x, id: idx + 1 }));
        renderAll();
      });
    });
  }

  renderPager("truckPager", state.truckPage, totalPages, (p) => {
    state.truckPage = p;
    renderTrucks();
  });
}

function renderPager(elemId, page, totalPages, onChange) {
  const box = el(elemId);
  if (totalPages <= 1) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  box.innerHTML = `
    <button class="btn btn-secondary" ${page <= 1 ? "disabled" : ""} id="${elemId}_p">◀</button>
    <span style="font-size:0.82rem;color:var(--text-muted)">Trang ${page} / ${totalPages}</span>
    <button class="btn btn-secondary" ${page >= totalPages ? "disabled" : ""} id="${elemId}_n">▶</button>
  `;
  el(`${elemId}_p`).onclick = () => onChange(page - 1);
  el(`${elemId}_n`).onclick = () => onChange(page + 1);
}

// ============================================================================
// CHẠY THUẬT TOÁN & ANIMATION XẾP HÀNG GỌN GÀNG
// ============================================================================
async function runSimulation(overrideAlgo = null, autoShowModal = true) {
  stopAnimation();
  const algo = overrideAlgo || el("selAlgo").value;
  if (overrideAlgo) el("selAlgo").value = overrideAlgo;

  el("btnRunSim").disabled = true;
  el("btnRunSim").textContent = "⏳ Đang chạy...";

  try {
    const resp = await fetch("/api/solve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: formatInpText(state.orders, state.trucks), algo, timeout_ms: 3000 }),
    });
    const data = await resp.json();
    if (data.error) throw new Error(data.error);
    applyResult(data.result, autoShowModal);
  } catch (err) {
    alert("Lỗi: " + err.message);
  } finally {
    el("btnRunSim").disabled = false;
    el("btnRunSim").textContent = "▶ Chạy";
  }
}

function applyResult(result, autoShowModal = true) {
  stopAnimation();
  state.simResult = result;
  state.stepIndex = 0;
  state.activeOrderId = null;
  state.paused = false;

  if (result.status === "SKIPPED") {
    state.simSteps = [];
    renderAll();
    updateSimButtons();
    if (autoShowModal) showResultModal(result);
    return;
  }

  const steps = [];
  for (const t of result.trucks || []) {
    for (const oid of t.orders || []) steps.push({ orderId: oid, truckId: t.id });
  }
  state.simSteps = steps;

  let speedMs = Number(el("selSpeed").value);
  if (steps.length > 60) speedMs = 0;

  if (speedMs === 0 || steps.length === 0) {
    state.stepIndex = steps.length;
    renderAll();
    updateSimButtons();
    if (autoShowModal) showResultModal(result);
    return;
  }

  renderAll();
  startTimer(speedMs, autoShowModal);
}

function startTimer(speedMs, autoShowModal = true) {
  stopAnimation();
  state.paused = false;
  state.timerId = setInterval(() => {
    if (state.stepIndex < state.simSteps.length) {
      state.activeOrderId = state.simSteps[state.stepIndex].orderId;
      state.stepIndex++;
      renderAll();
      updateSimButtons();
    } else {
      stopAnimation();
      state.activeOrderId = null;
      renderAll();
      updateSimButtons();
      if (autoShowModal && state.simResult) showResultModal(state.simResult);
    }
  }, speedMs);
  updateSimButtons();
}

function stopAnimation() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

// ============================================================================
// MODAL TỔNG KẾT & MODAL SO SÁNH
// ============================================================================
function buildRingCard(label, pct, color, primaryText, secondaryText) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const offset = circ * (1 - clamped / 100);
  return `
    <div class="metric-card">
      <div class="metric-label">${label}</div>
      <div class="ring-wrap">
        <svg viewBox="0 0 92 92">
          <circle cx="46" cy="46" r="${r}" fill="none" stroke="#334155" stroke-width="8"></circle>
          <circle cx="46" cy="46" r="${r}" fill="none" stroke="${color}" stroke-width="8"
                  stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}"
                  stroke-dashoffset="${offset.toFixed(2)}"></circle>
        </svg>
        <div class="ring-text" style="color:${color}">${clamped}%</div>
      </div>
      <div class="metric-value" style="color:${color}; font-size:1.3rem">${primaryText}</div>
      <div class="metric-sub">${secondaryText}</div>
    </div>`;
}

function showResultModal(res) {
  const titleEl = el("resModalTitle");
  const subEl = el("resModalSubtitle");
  const grid = el("resMetricsGrid");
  const algoLabel = ALGO_NAMES[res.algo_id] || res.algo_id;

  if (res.status === "SKIPPED") {
    titleEl.className = "modal-title-warn";
    titleEl.textContent = "⚠️ Bài toán vượt giới hạn thuật toán chính xác";
    subEl.textContent = `${algoLabel} chỉ áp dụng cho cỡ nhỏ (N ≤ 16, K ≤ 6).`;
    grid.innerHTML = `<div class="metric-card" style="grid-column:1/-1">
      <div class="metric-sub">Hãy chọn <b>Tham lam (Greedy)</b>, <b>Balo 0/1 tuần tự</b> hoặc <b>Tìm kiếm cục bộ (Local Search)</b> để giải bài toán cỡ lớn này!</div>
    </div>`;
    el("btnDownloadOut").classList.add("hidden");
    el("resultModal").classList.remove("hidden");
    return;
  }

  el("btnDownloadOut").classList.remove("hidden");
  titleEl.className = "modal-title-success";
  titleEl.textContent = res.status === "TIMEOUT" ? "⏱️ Hết thời gian — Trả nghiệm tốt nhất" : "🎉 Xếp xe hoàn tất!";
  subEl.textContent = `${algoLabel} • ${state.orders.length} đơn hàng × ${state.trucks.length} xe tải`;

  const activeTrucks = (res.trucks || []).filter((t) => t.active);
  const sumLoad = activeTrucks.reduce((a, t) => a + t.load, 0);
  const sumUq = activeTrucks.reduce((a, t) => a + t.uq, 0);
  const utilPct = sumUq > 0 ? (100 * sumLoad) / sumUq : 0;
  const orderPct = state.orders.length > 0 ? (100 * res.served_orders) / state.orders.length : 0;

  let timeSub = `${res.trucks_used}/${state.trucks.length} xe xuất bến`;
  if (res.nodes_visited > 0) {
    const pruned = res.pruned_lq + res.pruned_ub;
    timeSub = `Duyệt ${res.nodes_visited.toLocaleString()} nút` + (pruned > 0 ? ` • Cắt ${pruned.toLocaleString()} nhánh` : "");
  }

  grid.innerHTML = `
    <div class="metric-card">
      <div class="metric-label">💰 Tổng lợi nhuận ròng</div>
      <div class="metric-value" style="color:var(--success); font-size:2.2rem">+${res.benefit.toLocaleString()}</div>
      <div class="metric-sub">Thu ${res.total_revenue.toLocaleString()} − Phí xe ${res.total_truck_cost.toLocaleString()}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">⚡ Thời gian chạy</div>
      <div class="metric-value" style="color:var(--sky); font-size:2rem">${res.time_ms.toFixed(2)} ms</div>
      <div class="metric-sub">${timeSub}</div>
    </div>
    ${buildRingCard("📦 Đơn hàng phục vụ", orderPct, "#fbbf24", `${res.served_orders} / ${state.orders.length} đơn`, "Tỷ lệ đơn đã lên xe")}
    ${buildRingCard("🚚 Lấp đầy xe mở", utilPct, "#34d399", `${res.trucks_used} / ${state.trucks.length} xe`, `Tổng tải ${sumLoad} / ${sumUq}`)}
  `;
  el("resultModal").classList.remove("hidden");
}

async function openCompareAll() {
  const n = state.orders.length, k = state.trucks.length;
  const mode = (n <= 15 && k <= 4) ? "all" : "heuristic";

  el("btnCompareAll").disabled = true;
  el("btnCompareAll").textContent = "⏳ Đang so sánh...";

  try {
    const resp = await fetch("/api/solve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: formatInpText(state.orders, state.trucks), algo: mode, timeout_ms: 2500 }),
    });
    const data = await resp.json();
    if (data.error) throw new Error(data.error);

    const results = data.results || [];
    const maxBen = Math.max(...results.map((r) => r.benefit), 0);

    el("compareSubtitle").textContent = `Bài toán hiện tại: ${n} đơn hàng × ${k} xe tải. Bấm "Xem" ở từng dòng để quan sát cách xếp xe của thuật toán đó.`;

    const tbody = el("compareTable").querySelector("tbody");
    tbody.innerHTML = results.map((r) => {
      const win = r.status !== "SKIPPED" && r.benefit === maxBen;
      const isExact = ["sub1", "sub2", "sub3"].includes(r.algo_id);
      return `
        <tr class="${win ? "winner-row" : ""}">
          <td><b>${ALGO_NAMES[r.algo_id] || r.algo_id}</b></td>
          <td>${isExact ? "Chính xác" : "Heuristic"}</td>
          <td style="color:${win ? "var(--success)" : "var(--text)"}; font-weight:800">${r.benefit.toLocaleString()}</td>
          <td>${r.time_ms.toFixed(2)}</td>
          <td>${r.served_orders}/${n}</td>
          <td>${r.trucks_used}/${k}</td>
          <td>${r.nodes_visited > 0 ? r.nodes_visited.toLocaleString() : "—"}</td>
          <td><button class="btn btn-secondary" style="padding:4px 10px;font-size:0.78rem" data-view-algo="${r.algo_id}">👁️ Xem</button></td>
        </tr>`;
    }).join("");

    tbody.querySelectorAll("button[data-view-algo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = results.find((x) => x.algo_id === btn.dataset.viewAlgo);
        if (picked) {
          el("compareModal").classList.add("hidden");
          el("selAlgo").value = picked.algo_id;
          el("selSpeed").value = "0";
          applyResult(picked, false);
        }
      });
    });
    el("compareModal").classList.remove("hidden");
  } catch (err) {
    alert("Lỗi so sánh: " + err.message);
  } finally {
    el("btnCompareAll").disabled = false;
    el("btnCompareAll").textContent = "⚔️ So sánh thuật toán";
  }
}

// ============================================================================
// SINH NGẪU NHIÊN & TIỆN ÍCH
// ============================================================================
function generateRandomClient(n, k, lqRatio, maxCost) {
  const wMax = n <= 20 ? 30 : 45;
  const pMax = n <= 20 ? 60 : 90;
  const orders = [];
  for (let i = 1; i <= n; i++) {
    orders.push({
      id: i,
      w: Math.floor(Math.random() * (wMax - 3)) + 4,
      p: Math.floor(Math.random() * (pMax - 9)) + 10,
    });
  }
  const buckets = new Array(k).fill(0);
  for (const o of orders) {
    if (Math.random() < 0.88) buckets[Math.floor(Math.random() * k)] += o.w;
  }
  const trucks = [];
  for (let j = 0; j < k; j++) {
    const uq = Math.min(1500, Math.max(15, buckets[j] + Math.floor(Math.random() * 10)));
    const lq = Math.min(uq, Math.max(1, Math.round(uq * lqRatio)));
    const c = Math.floor(Math.random() * maxCost) + 1;
    trucks.push({ id: j + 1, lq, uq, c });
  }
  return { orders, trucks };
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ============================================================================
// SỰ KIỆN
// ============================================================================
function bindEvents() {
  el("btnModeDesign").addEventListener("click", () => setMode("design"));
  el("btnModeSim").addEventListener("click", () => setMode("simulation"));

  el("btnAddOrder").addEventListener("click", () => {
    state.orders.push({ id: state.orders.length + 1, w: 10, p: 25 });
    renderAll();
  });
  el("btnAddTruck").addEventListener("click", () => {
    state.trucks.push({ id: state.trucks.length + 1, lq: 20, uq: 30, c: 10 });
    renderAll();
  });

  el("fileUpload").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const parsed = parseInpText(await file.text());
      state.orders = parsed.orders;
      state.trucks = parsed.trucks;
      state.instanceName = file.name;
      resetSimState();
      renderAll();
    } catch (err) {
      alert("File không hợp lệ: " + err.message);
    }
    e.target.value = "";
  });

  el("btnOpenRawInp").addEventListener("click", () => {
    el("rawInpTextarea").value = formatInpText(state.orders, state.trucks);
    el("rawErrorMsg").classList.add("hidden");
    el("rawModal").classList.remove("hidden");
  });
  el("btnApplyRaw").addEventListener("click", () => {
    try {
      const parsed = parseInpText(el("rawInpTextarea").value);
      state.orders = parsed.orders;
      state.trucks = parsed.trucks;
      state.instanceName = `custom_${parsed.orders.length}x${parsed.trucks.length}.inp`;
      el("rawModal").classList.add("hidden");
      resetSimState();
      renderAll();
    } catch (err) {
      el("rawErrorMsg").textContent = err.message;
      el("rawErrorMsg").classList.remove("hidden");
    }
  });
  el("btnDownloadInp").addEventListener("click", () => {
    downloadTextFile(state.instanceName, el("rawInpTextarea").value);
  });

  el("btnOpenRandom").addEventListener("click", () => el("randomModal").classList.remove("hidden"));
  el("genN").addEventListener("input", (e) => (el("lblGenN").textContent = e.target.value));
  el("genK").addEventListener("input", (e) => (el("lblGenK").textContent = e.target.value));
  el("genLQ").addEventListener("input", (e) => (el("lblGenLQ").textContent = e.target.value + "%"));
  el("genC").addEventListener("input", (e) => (el("lblGenC").textContent = e.target.value));
  el("btnDoGenerate").addEventListener("click", () => {
    const n = Number(el("genN").value);
    const k = Number(el("genK").value);
    const lqRatio = Number(el("genLQ").value) / 100;
    const cMax = Number(el("genC").value);
    const gen = generateRandomClient(n, k, lqRatio, cMax);
    state.orders = gen.orders;
    state.trucks = gen.trucks;
    state.instanceName = `random_${n}x${k}.inp`;
    el("randomModal").classList.add("hidden");
    resetSimState();
    renderAll();
  });

  el("btnRunSim").addEventListener("click", () => runSimulation(null, true));
  el("btnCompareAll").addEventListener("click", openCompareAll);
  el("btnShowSummary").addEventListener("click", () => {
    if (state.simResult) showResultModal(state.simResult);
  });

  el("btnPause").addEventListener("click", () => {
    if (state.timerId !== null) {
      stopAnimation();
      state.paused = true;
    } else if (state.stepIndex < state.simSteps.length) {
      startTimer(Math.max(80, Number(el("selSpeed").value) || 240), true);
    }
    updateSimButtons();
  });

  el("btnStep").addEventListener("click", () => {
    stopAnimation();
    state.paused = true;
    if (state.stepIndex < state.simSteps.length) {
      state.activeOrderId = state.simSteps[state.stepIndex].orderId;
      state.stepIndex++;
      renderAll();
      if (state.stepIndex >= state.simSteps.length) {
        state.activeOrderId = null;
        renderAll();
        showResultModal(state.simResult);
      }
    }
    updateSimButtons();
  });

  el("btnResetSim").addEventListener("click", () => {
    stopAnimation();
    state.stepIndex = 0;
    state.activeOrderId = null;
    state.paused = true;
    renderAll();
    updateSimButtons();
  });

  el("btnSortOrders").addEventListener("click", () => {
    state.orderSortByW = !state.orderSortByW;
    const btn = el("btnSortOrders");
    btn.classList.toggle("active", state.orderSortByW);
    btn.textContent = state.orderSortByW ? "✓ Sort (giảm theo W)" : "⇅ Sort (giảm theo W)";
    state.orderPage = 1;
    renderOrders();
  });

  el("selOrderFilter").addEventListener("change", (e) => {
    state.orderFilter = e.target.value;
    state.orderPage = 1;
    renderOrders();
  });
  el("selTruckFilter").addEventListener("change", (e) => {
    state.truckFilter = e.target.value;
    state.truckPage = 1;
    renderTrucks();
  });

  el("btnCloseResult").addEventListener("click", () => el("resultModal").classList.add("hidden"));
  el("btnDownloadOut").addEventListener("click", () => {
    if (!state.simResult) return;
    const assign = state.simResult.assign || [];
    const pairs = [];
    for (let i = 0; i < assign.length; i++) {
      if (assign[i] > 0) pairs.push(`${i + 1} ${assign[i]}`);
    }
    downloadTextFile(`result_${state.simResult.algo_id}.txt`, `${pairs.length}\n${pairs.join("\n")}\n`);
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => el(btn.dataset.close).classList.add("hidden"));
  });
  document.querySelectorAll(".modal-overlay").forEach((ov) => {
    ov.addEventListener("click", (e) => {
      if (e.target === ov) ov.classList.add("hidden");
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  initPresets();
});
