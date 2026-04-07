#!/bin/bash
# ================================================
# Seekho — cPanel Deployment Script
# ================================================
# Run this on your cPanel server via SSH Terminal
# Usage: bash deploy.sh

set -e

echo "=========================================="
echo " Seekho Deployment Script"
echo "=========================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

step() { echo -e "\n${GREEN}[STEP]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1"; exit 1; }

# Check Node.js
step "Checking Node.js version..."
node -v || fail "Node.js not found. Set it up via cPanel > Setup Node.js App"

# Check npm
npm -v || fail "npm not found"

# Create logs directory
mkdir -p logs

# Install dependencies
step "Installing production dependencies..."
npm ci --omit=dev 2>/dev/null || npm install --omit=dev

# Also install dev deps temporarily for build
step "Installing build dependencies..."
npm install

# Build the app
step "Building Next.js application..."
npm run build || fail "Build failed!"

# Remove dev dependencies after build
step "Cleaning up dev dependencies..."
npm prune --omit=dev 2>/dev/null || true

# Create required directories
mkdir -p .next/standalone/public
mkdir -p .next/standalone/.next/static

# Copy public assets to standalone
step "Copying public assets..."
cp -r public/* .next/standalone/public/ 2>/dev/null || true
cp -r .next/static .next/standalone/.next/ 2>/dev/null || true

# Copy .env to standalone
if [ -f .env ]; then
  cp .env .next/standalone/.env
  step ".env copied to standalone"
else
  warn "No .env file found! Copy .env.production to .env and fill in values"
fi

# Copy server.js
cp server.js .next/standalone/ 2>/dev/null || true

step "Build complete!"

echo ""
echo "=========================================="
echo " Next Steps"
echo "=========================================="
echo ""
echo " 1. Make sure .env exists with production values"
echo " 2. Import seekho.sql into your cPanel MySQL database"
echo " 3. Start the app:"
echo "    - Via cPanel Node.js App: click 'Restart'"
echo "    - Via PM2: pm2 start ecosystem.config.js --env production"
echo "    - Manual: NODE_ENV=production node server.js"
echo ""
echo " 4. Seed initial data (one-time):"
echo "    Set ALLOW_SEED=true in .env, then:"
echo "    curl -X POST https://yourdomain.com/api/seed"
echo "    Then set ALLOW_SEED=false again!"
echo ""
echo -e "${GREEN}Done!${NC}"
