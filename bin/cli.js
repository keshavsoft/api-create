#!/usr/bin/env node
import { resolve } from "node:path";
import { startServer } from "../app.js";

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
  console.log("Usage:");
  console.log("  api-create                     Start server targeting process.cwd()");
  console.log("  api-create --port <number>     Port to listen on (default: 3005, or PORT env)");
  console.log("  api-create --dir <path>        Target root directory (default: process.cwd())");
  console.log("  api-create --help              Show this help message");
  process.exit(0);
}

function readFlagValue(names) {
  for (const name of names) {
    const idx = args.indexOf(name);
    if (idx !== -1) {
      const value = args[idx + 1];
      if (!value || value.startsWith("-")) {
        throw new Error(`Missing value after ${name}.`);
      }
      return value;
    }
    const inline = args.find((arg) => arg.startsWith(`${name}=`));
    if (inline) {
      const value = inline.slice(name.length + 1);
      if (!value) {
        throw new Error(`Missing value after ${name}=.`);
      }
      return value;
    }
  }
  return undefined;
}

let port;
let targetDir;
try {
  const portValue = readFlagValue(["--port", "-p"]);
  port = portValue !== undefined ? Number(portValue) : Number(process.env.PORT || 3005);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid port: ${portValue}`);
  }

  const dirValue = readFlagValue(["--dir", "-d"]);
  targetDir = resolve(dirValue || process.cwd());
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

await startServer({ rootDir: targetDir, port });
