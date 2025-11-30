#!/bin/bash

# Content Pipeline Manager - Stop Script

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🛑 Stopping Content Pipeline Manager..."

# Stop backend
if [ -f .backend.pid ]; then
    kill $(cat .backend.pid) 2>/dev/null || true
    rm .backend.pid
    echo "✓ Backend stopped"
fi

# Stop frontend
if [ -f .frontend.pid ]; then
    kill $(cat .frontend.pid) 2>/dev/null || true
    rm .frontend.pid
    echo "✓ Frontend stopped"
fi

# Kill any remaining processes on ports
lsof -ti:4000 2>/dev/null | xargs kill -9 2>/dev/null || true
lsof -ti:3001 2>/dev/null | xargs kill -9 2>/dev/null || true

# Stop Docker containers
if command -v docker &> /dev/null; then
    docker compose down 2>/dev/null || docker-compose down 2>/dev/null || true
    echo "✓ Databases stopped"
fi

echo ""
echo "👋 All services stopped"
