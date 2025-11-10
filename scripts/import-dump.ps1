# MongoDB Dump Import Script (PowerShell)
# This script imports MongoDB dumps from the db/dump directory

$ErrorActionPreference = "Stop"

$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$PROJECT_ROOT = Split-Path -Parent $SCRIPT_DIR
$DUMP_DIR = Join-Path $PROJECT_ROOT "db\dump"

# Default values
$MONGO_HOST = if ($env:MONGO_HOST) { $env:MONGO_HOST } else { "localhost" }
$MONGO_PORT = if ($env:MONGO_PORT) { $env:MONGO_PORT } else { "27017" }
$MONGO_DATABASE = if ($env:MONGO_DATABASE) { $env:MONGO_DATABASE } else { "tvi" }

Write-Host "🚀 TVI MongoDB Dump Importer" -ForegroundColor Green
Write-Host ""

# Check if mongorestore is available
$mongorestorePath = Get-Command mongorestore -ErrorAction SilentlyContinue
if (-not $mongorestorePath) {
    Write-Host "❌ Error: mongorestore is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install MongoDB Database Tools: https://www.mongodb.com/try/download/database-tools" -ForegroundColor Yellow
    exit 1
}

# Check if dump directory exists
if (-not (Test-Path $DUMP_DIR)) {
    Write-Host "❌ Error: Dump directory not found at $DUMP_DIR" -ForegroundColor Red
    exit 1
}

# Display configuration
Write-Host "Configuration:" -ForegroundColor Blue
Write-Host "  Host: $MONGO_HOST"
Write-Host "  Port: $MONGO_PORT"
Write-Host "  Database: $MONGO_DATABASE"
Write-Host "  Dump Directory: $DUMP_DIR"
Write-Host ""

# Check if databases exist in dump
$adminPath = Join-Path $DUMP_DIR "admin"
$tviPath = Join-Path $DUMP_DIR "tvi"

if (-not (Test-Path $adminPath) -and -not (Test-Path $tviPath)) {
    Write-Host "❌ Error: No database dumps found in $DUMP_DIR" -ForegroundColor Red
    Write-Host "Expected directories: admin\ and/or tvi\" -ForegroundColor Yellow
    exit 1
}

# Function to restore a database
function Restore-Database {
    param(
        [string]$DbName,
        [string]$DbPath
    )
    
    if (-not (Test-Path $DbPath)) {
        Write-Host "⚠️  Skipping $DbName: directory not found" -ForegroundColor Yellow
        return $true
    }
    
    Write-Host "📦 Restoring database: $DbName" -ForegroundColor Blue
    
    $connectionString = "$MONGO_HOST`:$MONGO_PORT"
    
    try {
        & mongorestore --host $connectionString --db $DbName --drop $DbPath
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Successfully restored database: $DbName" -ForegroundColor Green
            return $true
        } else {
            Write-Host "❌ Failed to restore database: $DbName" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "❌ Error restoring database $DbName : $_" -ForegroundColor Red
        return $false
    }
}

# Restore databases
Write-Host "Starting import process..." -ForegroundColor Yellow
Write-Host ""

$errors = 0

# Restore admin database if it exists
if (Test-Path $adminPath) {
    if (-not (Restore-Database -DbName "admin" -DbPath $adminPath)) {
        $errors++
    }
    Write-Host ""
}

# Restore tvi database if it exists
if (Test-Path $tviPath) {
    if (-not (Restore-Database -DbName $MONGO_DATABASE -DbPath $tviPath)) {
        $errors++
    }
    Write-Host ""
}

# Summary
if ($errors -eq 0) {
    Write-Host "✅ All databases imported successfully!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "❌ Import completed with $errors error(s)" -ForegroundColor Red
    exit 1
}

