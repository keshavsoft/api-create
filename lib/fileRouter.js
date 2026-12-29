import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const METHODS = ["get", "post", "put", "delete"];

async function scanEndpoints(dir, targetFile, parent = "") {
  const entries = await readdir(dir, { withFileTypes: true });
  const matches = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const absPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nextParent = parent ? `${parent}/${entry.name}` : entry.name;
      matches.push(...await scanEndpoints(absPath, targetFile, nextParent));
    } else if (entry.isFile() && entry.name === targetFile) {
      const relFile = parent ? `${parent}/${entry.name}` : entry.name;
      matches.push({ absPath, relFile, folderPath: parent });
    }
  }
  return matches;
}

/**
 * Recursively finds every `end-points.js` under baseDir, derives the route
 * from its folder path, and hooks exported HTTP methods onto `app` with `context`.
 */
export async function mountEndpoints({
  app,
  baseDir,
  prefix = "",
  targetFile = "end-points.js",
  context = {}
} = {}) {
  const absBase = resolve(baseDir);
  const cleanPrefix = prefix.replace(/\/+$/, "");
  const files = await scanEndpoints(absBase, targetFile);
  const routes = [];

  for (const file of files) {
    const mod = await import(pathToFileURL(file.absPath).href);
    const endpoints = mod.default;
    if (!endpoints || typeof endpoints !== "object") continue;

    const folderRoute = file.folderPath ? `/${file.folderPath}` : "";
    const fullPath = `${cleanPrefix}${folderRoute}` || "/";

    for (const method of METHODS) {
      const handler = endpoints[method];
      if (typeof handler !== "function") continue;

      app[method](fullPath, (req, res, payloadOrId) => handler(req, res, payloadOrId, context));
      routes.push({
        method: method.toUpperCase(),
        path: fullPath,
        file: file.relFile
      });
    }
  }

  return routes.sort((a, b) => a.path.localeCompare(b.path));
}
