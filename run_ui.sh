#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if [ ! -f "build/solver" ]; then
  echo "Đang biên dịch lõi C++..."
  make
fi

exec python3 ui/server.py "$@"
