#!/bin/bash

# Script to clone private dependencies for Docker build
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Cloning private dependencies...${NC}"

# Create deps directory if it doesn't exist
mkdir -p deps

# Clone wizzit-logger if it doesn't exist or update it
if [ ! -d "deps/wizzit-logger" ]; then
    echo -e "${YELLOW}Cloning wizzit-logger...${NC}"
    git clone git@github.com:wizzitdigital/wizzit-logger.git deps/wizzit-logger
else
    echo -e "${YELLOW}Updating wizzit-logger...${NC}"
    cd deps/wizzit-logger
    git pull origin main
    cd ../..
fi

echo -e "${GREEN}Dependencies cloned successfully!${NC}"