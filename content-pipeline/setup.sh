#!/bin/bash

# Content Pipeline Manager - Full Setup Script for Fresh Linux VM
# Run this once on a new machine to install everything and start the app

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "=============================================="
echo "  Content Pipeline Manager - Full Setup"
echo "=============================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

# Detect OS
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS="mac"
    echo -e "${BLUE}Detected: macOS${NC}"
elif [[ -f /etc/debian_version ]]; then
    OS="debian"
    echo -e "${BLUE}Detected: Debian/Ubuntu${NC}"
elif [[ -f /etc/redhat-release ]]; then
    OS="redhat"
    echo -e "${BLUE}Detected: RedHat/CentOS${NC}"
else
    OS="linux"
    echo -e "${BLUE}Detected: Linux${NC}"
fi

# ============================================
# 1. Install Node.js if not present
# ============================================
echo ""
echo -e "${YELLOW}[1/5] Checking Node.js...${NC}"

if ! command -v node &> /dev/null; then
    echo "Installing Node.js 20..."
    
    if [[ "$OS" == "mac" ]]; then
        if command -v brew &> /dev/null; then
            brew install node@20
        else
            echo "Installing Homebrew first..."
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
            brew install node@20
        fi
    elif [[ "$OS" == "debian" ]]; then
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs
    elif [[ "$OS" == "redhat" ]]; then
        curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
        sudo yum install -y nodejs
    fi
else
    echo -e "${GREEN}✓ Node.js $(node -v) already installed${NC}"
fi

# ============================================
# 2. Install Docker if not present
# ============================================
echo ""
echo -e "${YELLOW}[2/5] Checking Docker...${NC}"

if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    
    if [[ "$OS" == "mac" ]]; then
        echo -e "${RED}Please install Docker Desktop from: https://docker.com/products/docker-desktop${NC}"
        echo "Then run this script again."
        exit 1
    elif [[ "$OS" == "debian" ]]; then
        sudo apt-get update
        sudo apt-get install -y ca-certificates curl gnupg
        sudo install -m 0755 -d /etc/apt/keyrings
        curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
        sudo chmod a+r /etc/apt/keyrings/docker.gpg
        echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
        sudo apt-get update
        sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
        sudo usermod -aG docker $USER
        echo -e "${YELLOW}Note: You may need to log out and back in for Docker permissions${NC}"
    elif [[ "$OS" == "redhat" ]]; then
        sudo yum install -y yum-utils
        sudo yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
        sudo yum install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
        sudo systemctl start docker
        sudo systemctl enable docker
        sudo usermod -aG docker $USER
    fi
else
    echo -e "${GREEN}✓ Docker already installed${NC}"
fi

# Ensure docker compose is available (v2 syntax)
if ! docker compose version &> /dev/null 2>&1; then
    if command -v docker-compose &> /dev/null; then
        echo -e "${YELLOW}Using docker-compose (v1)${NC}"
        DOCKER_COMPOSE="docker-compose"
    else
        echo -e "${RED}Docker Compose not found. Installing...${NC}"
        sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        sudo chmod +x /usr/local/bin/docker-compose
        DOCKER_COMPOSE="docker-compose"
    fi
else
    DOCKER_COMPOSE="docker compose"
fi

# ============================================
# 3. Setup environment file
# ============================================
echo ""
echo -e "${YELLOW}[3/5] Setting up environment...${NC}"

if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${YELLOW}⚠ Created .env from .env.example${NC}"
        echo -e "${YELLOW}⚠ Please edit .env with your OAuth credentials!${NC}"
    else
        echo -e "${RED}❌ No .env.example found${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✓ .env file exists${NC}"
fi

# ============================================
# 4. Install dependencies
# ============================================
echo ""
echo -e "${YELLOW}[4/5] Installing dependencies...${NC}"

echo "Installing backend dependencies..."
npm install

echo "Installing frontend dependencies..."
cd frontend && npm install && cd ..

echo -e "${GREEN}✓ Dependencies installed${NC}"

# ============================================
# 5. Start everything
# ============================================
echo ""
echo -e "${YELLOW}[5/5] Starting services...${NC}"

# Start databases
echo "Starting MongoDB & Redis..."
$DOCKER_COMPOSE up -d

# Wait for databases
echo "Waiting for databases to be ready..."
sleep 5

# Check if MongoDB is ready
until docker exec content-pipeline-mongo mongosh --eval "db.runCommand('ping')" &> /dev/null; do
    echo "Waiting for MongoDB..."
    sleep 2
done
echo -e "${GREEN}✓ MongoDB ready${NC}"

# Check if Redis is ready
until docker exec content-pipeline-redis redis-cli ping &> /dev/null; do
    echo "Waiting for Redis..."
    sleep 2
done
echo -e "${GREEN}✓ Redis ready${NC}"

# Kill any existing processes on our ports
lsof -ti:4000 2>/dev/null | xargs kill -9 2>/dev/null || true
lsof -ti:3001 2>/dev/null | xargs kill -9 2>/dev/null || true

# Start backend in background
echo "Starting backend..."
nohup npm run dev > logs/backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > .backend.pid

# Wait for backend
sleep 5

# Check backend health
if curl -s http://localhost:4000/api/v1/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend running on port 4000${NC}"
else
    echo -e "${YELLOW}⚠ Backend starting... (check logs/backend.log)${NC}"
fi

# Start frontend in background
echo "Starting frontend..."
cd frontend
nohup npm run dev -- -p 3001 > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > ../.frontend.pid
cd ..

# Wait for frontend
sleep 8

echo ""
echo "=============================================="
echo -e "${GREEN}  ✅ Content Pipeline Manager is running!${NC}"
echo "=============================================="
echo ""
echo "  🌐 Frontend:  http://localhost:3001"
echo "  🔌 Backend:   http://localhost:4000"
echo "  📊 Health:    http://localhost:4000/api/v1/health"
echo ""
echo "  📁 Logs:"
echo "     Backend:  tail -f logs/backend.log"
echo "     Frontend: tail -f logs/frontend.log"
echo ""
echo "  🛑 To stop:   ./stop.sh"
echo ""
