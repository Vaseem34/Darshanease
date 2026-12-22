#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="$ROOT_DIR/.data/mongodb"
LOG_DIR="$ROOT_DIR/.data/logs"

mkdir -p "$DATA_DIR" "$LOG_DIR"

echo "=== Starting DarshanEase Standalone Local Stack ==="

# 1. Start MongoDB if not already listening on 27017
if ! lsof -nP -iTCP:27017 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Starting MongoDB (data path: $DATA_DIR)..."
  /usr/local/mongodb/bin/mongod \
    --dbpath "$DATA_DIR" \
    --port 27017 \
    --bind_ip 127.0.0.1 \
    --fork \
    --logpath "$LOG_DIR/mongod.log"
else
  echo "MongoDB already running on port 27017."
fi

# 2. Auto-seed if database has 0 temples
TEMPLE_COUNT=$(
  cd "$ROOT_DIR/backend" && node -e "
    const mongoose = require('mongoose');
    require('dotenv').config();
    mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/darshanease')
      .then(async () => {
        const count = await mongoose.connection.db.collection('temples').countDocuments();
        console.log(count);
        await mongoose.connection.close();
      })
      .catch(() => { console.log(0); process.exit(0); });
  "
)

if [ "${TEMPLE_COUNT:-0}" = "0" ] || [ "${1:-}" = "--seed" ]; then
  echo "Seeding DarshanEase database..."
  (cd "$ROOT_DIR/backend" && node seeds/seed.js)
fi

cleanup() {
  echo ""
  echo "Stopping DarshanEase backend and frontend..."
  [ -n "${BACKEND_PID:-}" ] && kill "$BACKEND_PID" 2>/dev/null || true
  [ -n "${FRONTEND_PID:-}" ] && kill "$FRONTEND_PID" 2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

# 3. Start Backend & Frontend
if ! lsof -nP -iTCP:5001 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Starting Backend API + Socket.IO on http://localhost:5001 ..."
  (cd "$ROOT_DIR/backend" && node server.js > "$LOG_DIR/backend.log" 2>&1) &
  BACKEND_PID=$!
else
  echo "Backend already running on port 5001."
fi

if ! lsof -nP -iTCP:5173 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Starting Frontend Vite Server on http://localhost:5173 ..."
  (cd "$ROOT_DIR/frontend" && npm run dev > "$LOG_DIR/frontend.log" 2>&1) &
  FRONTEND_PID=$!
else
  echo "Frontend already running on port 5173."
fi

sleep 2
echo ""
echo "DarshanEase is ready!"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:5001"
echo "  Press Ctrl+C to stop backend & frontend."

wait
