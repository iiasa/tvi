#!/usr/bin/env node

/**
 * MongoDB Dump Import Script (Cross-platform wrapper)
 * This script imports MongoDB dumps from the db/dump directory
 */

const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, "..");
const DUMP_DIR = path.join(PROJECT_ROOT, "db", "dump");

// Get MongoDB connection settings from environment or use defaults
const MONGO_HOST = process.env.MONGO_HOST || "localhost";
const MONGO_PORT = process.env.MONGO_PORT || "27017";
const MONGO_DATABASE = process.env.MONGO_DATABASE || "tvi";

// Colors for output
const colors = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkCommand(command) {
  try {
    execSync(`${command} --version`, { stdio: "ignore" });
    return true;
  } catch (error) {
    // Try with .exe extension on Windows
    if (os.platform() === "win32") {
      try {
        execSync(`${command}.exe --version`, { stdio: "ignore" });
        return true;
      } catch (e) {
        // Try common Windows installation paths
        const commonPaths = [
          "C:\\Program Files\\MongoDB\\Tools\\100\\bin\\mongorestore.exe",
          "C:\\Program Files\\MongoDB\\Database Tools\\bin\\mongorestore.exe",
          "C:\\mongodb\\bin\\mongorestore.exe",
          path.join(os.homedir(), "mongodb", "bin", "mongorestore.exe"),
        ];
        for (const exePath of commonPaths) {
          if (fs.existsSync(exePath)) {
            return true;
          }
        }
        return false;
      }
    }
    return false;
  }
}

function getMongorestoreCommand() {
  if (os.platform() === "win32") {
    // Try direct command first
    try {
      execSync("mongorestore.exe --version", { stdio: "ignore" });
      return "mongorestore.exe";
    } catch (e) {
      // Try common Windows installation paths
      const commonPaths = [
        "C:\\Program Files\\MongoDB\\Tools\\100\\bin\\mongorestore.exe",
        "C:\\Program Files\\MongoDB\\Database Tools\\bin\\mongorestore.exe",
        "C:\\mongodb\\bin\\mongorestore.exe",
        path.join(os.homedir(), "mongodb", "bin", "mongorestore.exe"),
      ];
      for (const exePath of commonPaths) {
        if (fs.existsSync(exePath)) {
          return `"${exePath}"`;
        }
      }
    }
    return "mongorestore.exe";
  }
  return "mongorestore";
}

function checkMongorestore() {
  return checkCommand("mongorestore");
}

function restoreDatabase(dbName, dbPath) {
  if (!fs.existsSync(dbPath)) {
    log(`⚠️  Skipping ${dbName}: directory not found`, "yellow");
    return true;
  }

  log(`📦 Restoring database: ${dbName}`, "blue");

  const connectionString = `${MONGO_HOST}:${MONGO_PORT}`;
  const mongorestoreCmd = getMongorestoreCommand();
  const command = `${mongorestoreCmd} --host "${connectionString}" --db "${dbName}" --drop "${dbPath}"`;

  try {
    execSync(command, { stdio: "inherit", cwd: PROJECT_ROOT });
    log(`✅ Successfully restored database: ${dbName}`, "green");
    return true;
  } catch (error) {
    log(`❌ Failed to restore database: ${dbName}`, "red");
    return false;
  }
}

function main() {
  log("🚀 TVI MongoDB Dump Importer", "green");
  console.log("");

  // Check if mongorestore is available
  if (!checkMongorestore()) {
    log("❌ Error: mongorestore is not installed or not in PATH", "red");
    console.log("");
    log("Please install MongoDB Database Tools:", "yellow");
    console.log("");
    if (os.platform() === "win32") {
      log("For Windows:", "blue");
      log("1. Download from: https://www.mongodb.com/try/download/database-tools", "yellow");
      log("2. Extract and add the 'bin' folder to your PATH environment variable", "yellow");
      log("   Or install using Chocolatey: choco install mongodb-database-tools", "yellow");
      log("   Or install using Scoop: scoop install mongodb-database-tools", "yellow");
    } else {
      log("Download from: https://www.mongodb.com/try/download/database-tools", "yellow");
    }
    console.log("");
    log("After installation, make sure mongorestore is in your PATH", "yellow");
    log("You can verify by running: mongorestore --version", "yellow");
    console.log("");
    process.exit(1);
  }

  // Check if dump directory exists
  if (!fs.existsSync(DUMP_DIR)) {
    log(`❌ Error: Dump directory not found at ${DUMP_DIR}`, "red");
    process.exit(1);
  }

  // Display configuration
  log("Configuration:", "blue");
  console.log(`  Host: ${MONGO_HOST}`);
  console.log(`  Port: ${MONGO_PORT}`);
  console.log(`  Database: ${MONGO_DATABASE}`);
  console.log(`  Dump Directory: ${DUMP_DIR}`);
  console.log("");

  // Check if databases exist in dump
  const adminPath = path.join(DUMP_DIR, "admin");
  const tviPath = path.join(DUMP_DIR, "tvi");

  if (!fs.existsSync(adminPath) && !fs.existsSync(tviPath)) {
    log(`❌ Error: No database dumps found in ${DUMP_DIR}`, "red");
    log("Expected directories: admin/ and/or tvi/", "yellow");
    process.exit(1);
  }

  // Restore databases
  log("Starting import process...", "yellow");
  console.log("");

  let errors = 0;

  // Restore admin database if it exists
  if (fs.existsSync(adminPath)) {
    if (!restoreDatabase("admin", adminPath)) {
      errors++;
    }
    console.log("");
  }

  // Restore tvi database if it exists
  if (fs.existsSync(tviPath)) {
    if (!restoreDatabase(MONGO_DATABASE, tviPath)) {
      errors++;
    }
    console.log("");
  }

  // Summary
  if (errors === 0) {
    log("✅ All databases imported successfully!", "green");
    process.exit(0);
  } else {
    log(`❌ Import completed with ${errors} error(s)`, "red");
    process.exit(1);
  }
}

// Run the script
main();
