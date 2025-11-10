#!/bin/bash

# Seed Super Admin Script (Shell wrapper)
# This script can be used in Docker containers or local environments

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SERVER_DIR="$PROJECT_ROOT/src/server"

# Default values
MONGO_HOST="${MONGO_HOST:-localhost}"
MONGO_PORT="${MONGO_PORT:-27017}"
MONGO_DATABASE="${MONGO_DATABASE:-tvi}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 TVI Super Admin Seeder${NC}"
echo ""

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Error: Node.js is not installed or not in PATH${NC}"
    exit 1
fi

# Check if script exists
if [ ! -f "$SERVER_DIR/scripts/create-super-admin.js" ]; then
    echo -e "${RED}❌ Error: create-super-admin.js not found at $SERVER_DIR/scripts/create-super-admin.js${NC}"
    exit 1
fi

# Export environment variables
export MONGO_HOST
export MONGO_PORT
export MONGO_DATABASE

# Change to server directory
cd "$SERVER_DIR"

# Run the Node.js script with all passed arguments
echo -e "${YELLOW}Running seed script...${NC}"
echo ""

node scripts/create-super-admin.js "$@"

EXIT_CODE=$?

if [ $EXIT_CODE -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ Script completed successfully${NC}"
else
    echo ""
    echo -e "${RED}❌ Script failed with exit code $EXIT_CODE${NC}"
fi

exit $EXIT_CODE

