@echo off
REM Batch script to start TVI server on Windows
REM This script sets the required NODE_OPTIONS for Node.js 17+ compatibility

set NODE_ENV=dev
set NODE_NO_WARNINGS=1
set NODE_OPTIONS=--openssl-legacy-provider

node --no-deprecation app-tvi-cluster.js

