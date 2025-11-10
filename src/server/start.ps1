# PowerShell script to start TVI server on Windows
# This script sets the required NODE_OPTIONS for Node.js 17+ compatibility

$env:NODE_ENV = "dev"
$env:NODE_NO_WARNINGS = "1"
$env:NODE_OPTIONS = "--openssl-legacy-provider"

node --no-deprecation app-tvi-cluster.js

