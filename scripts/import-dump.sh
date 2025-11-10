#!/bin/bash

# MongoDB Dump Import Script
# This script imports MongoDB dumps from the db/dump directory

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DUMP_DIR="$PROJECT_ROOT/db/dump"

# Default values
MONGO_HOST="${MONGO_HOST:-localhost}"
MONGO_PORT="${MONGO_PORT:-27017}"
MONGO_DATABASE="${MONGO_DATABASE:-tvi}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 TVI MongoDB Dump Importer${NC}"
echo ""

# Check if mongorestore is available
if ! command -v mongorestore &> /dev/null; then
    echo -e "${RED}❌ Error: mongorestore is not installed or not in PATH${NC}"
    echo -e "${YELLOW}Please install MongoDB Database Tools: https://www.mongodb.com/try/download/database-tools${NC}"
    exit 1
fi

# Check if dump directory exists
if [ ! -d "$DUMP_DIR" ]; then
    echo -e "${RED}❌ Error: Dump directory not found at $DUMP_DIR${NC}"
    exit 1
fi

# Display configuration
echo -e "${BLUE}Configuration:${NC}"
echo -e "  Host: ${MONGO_HOST}"
echo -e "  Port: ${MONGO_PORT}"
echo -e "  Database: ${MONGO_DATABASE}"
echo -e "  Dump Directory: ${DUMP_DIR}"
echo ""

# Check if databases exist in dump
if [ ! -d "$DUMP_DIR/admin" ] && [ ! -d "$DUMP_DIR/tvi" ]; then
    echo -e "${RED}❌ Error: No database dumps found in $DUMP_DIR${NC}"
    echo -e "${YELLOW}Expected directories: admin/ and/or tvi/${NC}"
    exit 1
fi

# Function to restore a database
restore_database() {
    local db_name=$1
    local db_path="$DUMP_DIR/$db_name"
    
    if [ ! -d "$db_path" ]; then
        echo -e "${YELLOW}⚠️  Skipping $db_name: directory not found${NC}"
        return 0
    fi
    
    echo -e "${BLUE}📦 Restoring database: $db_name${NC}"
    
    mongorestore \
        --host "$MONGO_HOST:$MONGO_PORT" \
        --db "$db_name" \
        --drop \
        "$db_path"
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Successfully restored database: $db_name${NC}"
    else
        echo -e "${RED}❌ Failed to restore database: $db_name${NC}"
        return 1
    fi
}

# Restore databases
echo -e "${YELLOW}Starting import process...${NC}"
echo ""

ERRORS=0

# Restore admin database if it exists
if [ -d "$DUMP_DIR/admin" ]; then
    if ! restore_database "admin"; then
        ERRORS=$((ERRORS + 1))
    fi
    echo ""
fi

# Restore tvi database if it exists
if [ -d "$DUMP_DIR/tvi" ]; then
    if ! restore_database "$MONGO_DATABASE"; then
        ERRORS=$((ERRORS + 1))
    fi
    echo ""
fi

# Summary
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ All databases imported successfully!${NC}"
    exit 0
else
    echo -e "${RED}❌ Import completed with $ERRORS error(s)${NC}"
    exit 1
fi

