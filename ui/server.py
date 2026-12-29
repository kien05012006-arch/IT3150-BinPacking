#!/usr/bin/env python3
"""
Web server cục bộ siêu nhẹ (chỉ dùng thư viện chuẩn Python — không cần cài thêm gì)
phục vụ Giao diện Trực quan hóa Fleet Bin Packing (phong cách FireStar) và kết nối
trực tiếp tới lõi thuật toán C++ `./build/solver --json`.

Cách chạy:
  python3 ui/server.py
  Mở trình duyệt tại: http://localhost:8501
"""

from __future__ import annotations

import csv
import json
import mimetypes
import subprocess
import sys
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UI_DIR = ROOT / "ui"
DATA_DIR = ROOT / "data"
SOLVER_BIN = ROOT / "build" / "solver"
MANIFEST_CSV = DATA_DIR / "manifest.csv"
BENCHMARK_CSV = ROOT / "results" / "benchmark_full.csv"
CHARTS_DIR = ROOT / "results" / "charts"

HOST = "127.0.0.1"
PORT = 8501


def ensure_solver_built() -> None:
    if not SOLVER_BIN.exists():
        print("[INFO] Chưa thấy build/solver, đang tự động biên dịch bằng `make`...")
        subprocess.run(["make"], cwd=str(ROOT), check=True)


def load_demo_list() -> list[dict]:
    demo_dir = DATA_DIR / "demo"
    if not demo_dir.exists():
        return []
    rows = []
    for p in sorted(demo_dir.glob("*.inp")):
        lines = [ln.strip() for ln in p.read_text(encoding="utf-8").splitlines() if ln.strip()]
        if not lines:
            continue
        parts = lines[0].split()
        if len(parts) < 2:
            continue
        n, k = int(parts[0]), int(parts[1])
        has_cost = "0"
        for ln in lines[1 + n : 1 + n + k]:
            tp = ln.split()
            if len(tp) >= 3 and int(tp[2]) > 0:
                has_cost = "1"
                break
        rows.append({
            "file": f"demo/{p.name}",
            "category": "demo",
            "N": str(n),
            "K": str(k),
            "has_cost": has_cost,
        })
    return rows


def load_manifest_list() -> list[dict]:
    rows = load_demo_list()
    if MANIFEST_CSV.exists():
        with open(MANIFEST_CSV, encoding="utf-8") as f:
            rows.extend(csv.DictReader(f))
    return rows


def call_cpp_solver(inp_text: str, algo: str, timeout_ms: int) -> dict:
    ensure_solver_built()
    cmd = [
        str(SOLVER_BIN),
        "--algo", algo,
        "--json",
        "--timeout", str(timeout_ms),
    ]
    proc = subprocess.run(cmd, input=inp_text, text=True, capture_output=True)
    if not proc.stdout.strip():
        raise RuntimeError(f"Solver C++ lỗi (code {proc.returncode}): {proc.stderr.strip()}")
    return json.loads(proc.stdout)


class FleetUIHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        # Gọn log trên terminal
        sys.stdout.write(f"[HTTP] {self.command} {self.path} -> {args[1] if len(args) > 1 else ''}\n")

    def send_json(self, payload: dict | list, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def send_file(self, filepath: Path) -> None:
        if not filepath.exists() or not filepath.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        ctype, _ = mimetypes.guess_type(str(filepath))
        if filepath.suffix == ".js":
            ctype = "application/javascript; charset=utf-8"
        elif filepath.suffix == ".css":
            ctype = "text/css; charset=utf-8"
        elif filepath.suffix == ".html":
            ctype = "text/html; charset=utf-8"
        raw = filepath.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path == "/" or path == "/index.html":
            self.send_file(UI_DIR / "index.html")
            return
        if path in ("/style.css", "/app.js"):
            self.send_file(UI_DIR / path.lstrip("/"))
            return
        if path.startswith("/charts/"):
            fname = Path(path).name
            self.send_file(CHARTS_DIR / fname)
            return

        if path == "/api/tests":
            self.send_json({"tests": load_manifest_list()})
            return

        if path == "/api/test-content":
            rel = qs.get("file", [""])[0]
            target = (DATA_DIR / rel).resolve()
            if not str(target).startswith(str(DATA_DIR.resolve())) or not target.exists():
                self.send_json({"error": "Không tìm thấy file testcase."}, HTTPStatus.NOT_FOUND)
                return
            self.send_json({"file": rel, "content": target.read_text(encoding="utf-8")})
            return

        if path == "/api/benchmark":
            if not BENCHMARK_CSV.exists():
                self.send_json({"rows": []})
                return
            with open(BENCHMARK_CSV, encoding="utf-8") as f:
                rows = list(csv.DictReader(f))
            self.send_json({"rows": rows})
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not Found")

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/solve":
            self.send_error(HTTPStatus.NOT_FOUND, "Not Found")
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = self.rfile.read(length).decode("utf-8")
            req = json.loads(body)
            inp_text = req.get("input", "")
            algo = req.get("algo", "sub6")
            timeout_ms = int(req.get("timeout_ms", 3000))
            if algo not in ("sub1", "sub2", "sub3", "sub4", "sub5", "sub6", "all", "exact", "heuristic"):
                self.send_json({"error": f"Thuật toán không hợp lệ: {algo}"}, HTTPStatus.BAD_REQUEST)
                return
            data = call_cpp_solver(inp_text, algo, timeout_ms)
            self.send_json(data)
        except Exception as exc:
            self.send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)


def main() -> None:
    ensure_solver_built()
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    server = ThreadingHTTPServer((HOST, port), FleetUIHandler)
    print(f"============================================================")
    print(f"  🚚 BinPacking Visualizer (IT3150 Project I — Core C++17)")
    print(f"  🌐 Mở trình duyệt tại: http://{HOST}:{port}")
    print(f"  🛑 Nhấn Ctrl + C để dừng server")
    print(f"============================================================")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng server.")


if __name__ == "__main__":
    main()
