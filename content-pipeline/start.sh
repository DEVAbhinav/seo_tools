#!/bin/bash

# Content Pipeline Manager - Startup Script
# Works on Mac and Linux

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 Content Pipeline Manager - Starting..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${RED}❌ .env file not found!${NC}"
    echo "Copy .env.example to .env and add your credentials:"
    echo "  cp .env.example .env"
    exit 1
fi

# Check for Docker
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓ Docker found${NC}"
    
    # Start databases with Docker
    echo "📦 Starting MongoDB & Redis with Docker..."
    docker-compose up -d
    
    # Wait for databases to be ready
    echo "⏳ Waiting for databases..."
    sleep 3
else
    echo -e "${YELLOW}⚠ Docker not found - checking for local databases...${NC}"
    
    # Check MongoDB
    if ! command -v mongod &> /dev/null; then
        echo -e "${RED}❌ MongoDB not installed${NC}"
        echo "Install with: brew install mongodb-community (Mac) or apt install mongodb (Linux)"
        exit 1
    fi
    
    # Check Redis
    if ! command -v redis-server &> /dev/null; then
        echo -e "${RED}❌ Redis not installed${NC}"
        echo "Install with: brew install redis (Mac) or apt install redis-server (Linux)"
        exit 1
    fi
fi

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

# Install backend dependencies
echo "📦 Installing backend dependencies..."
npm install --silent

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend && npm install --silent && cd ..

# Kill any existing processes on our ports
echo "🧹 Cleaning up old processes..."
lsof -ti:4000 | xargs kill -9 2>/dev/null || true
lsof -ti:3001 | xargs kill -9 2>/dev/null || true

# Start backend
echo "🖥️  Starting backend on port 4000..."
npm run dev &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend
echo "🌐 Starting frontend on port 3001..."
cd frontend && npm run dev -- -p 3001 &
FRONTEND_PID=$!

# Wait for frontend to start
sleep 5

echo ""
echo -e "${GREEN}✅ Content Pipeline Manager is running!${NC}"
echo ""
echo "  📊 Frontend:  http://localhost:3001"
echo "  🔌 Backend:   http://localhost:4000"
echo "  📁 MongoDB:   mongodb://localhost:27017"
echo "  📮 Redis:     redis://localhost:6379"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Handle shutdown
cleanup() {
    echo ""
    echo "🛑 Shutting down..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    docker-compose down 2>/dev/null || true
    echo "👋 Goodbye!"
    exit 0
}

trap cleanup SIGINT SIGTERM

# Keep script running
wait
