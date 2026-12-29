import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { mountEndpoints } from "./lib/fileRouter.js";

const port = Number(process.env.PORT || 3005);
const rootDir = resolve(process.cwd());
const publicDir = resolve(rootDir, "public");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};
const routes = [];
const app = {
  get: (path, handler) => routes.push({
    method: "GET",
    path,
    handler
  }),
  post: (path, handler) => routes.push({
    method: "POST",
    path,
    handler
  }),
  put: (path, handler) => routes.push({
    method: "PUT",
    path,
    handler
  }),
  delete: (path, handler) => routes.push({
    method: "DELETE",
    path,
    handler
  })
};

async function readJsonBody(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

function matchPath(pattern, pathname) {
  if (pattern === pathname) return {
    matched: true,
    id: null
  };
  if (pattern.endsWith("/:id")) {
    const prefix = pattern.slice(0, -3);
    if (pathname.startsWith(prefix) && pathname.length > prefix.length) {
      return {
        matched: true,
        id: decodeURIComponent(pathname.slice(prefix.length))
      };
    }
  }
  return {
    matched: false,
    id: null
  };
}

async function tryServeStatic(pathname, res) {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = resolve(join(publicDir, rel));
  if (filePath !== publicDir && !filePath.startsWith(publicDir + sep)) return false;
  try {
    const data = await readFile(filePath);
    const contentType = mimeTypes[extname(filePath)] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": contentType
    });
    res.end(data);
    return true;
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "EISDIR") return false;
    throw error;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  try {
    for (const route of routes) {
      if (route.method !== req.method) continue;
      const match = matchPath(route.path, url.pathname);
      if (!match.matched) continue;
      if (req.method === "POST") {
        await route.handler(req, res, await readJsonBody(req));
      } else if (req.method === "PUT") {
        await route.handler(req, res, await readJsonBody(req), match.id);
      } else if (req.method === "DELETE") {
        await route.handler(req, res, match.id);
      } else {
        await route.handler(req, res);
      }
      return;
    }
    if (req.method === "GET" && await tryServeStatic(url.pathname, res)) return;
    res.writeHead(404, {
      "Content-Type": "application/json"
    });
    res.end(JSON.stringify({
      error: "Not found"
    }));
  } catch (error) {
    res.writeHead(error instanceof SyntaxError ? 400 : 500, {
      "Content-Type": "application/json"
    });
    res.end(JSON.stringify({
      error: error.message
    }));
  }
});

const discoveredRoutes = await mountEndpoints({
  app,
  baseDir: resolve(rootDir, "api"),
  prefix: "/api",
  context: { rootDir }
});

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`Target rootDir: ${rootDir}`);
  for (const route of discoveredRoutes) {
    console.log(`  ${route.method.padEnd(6)} ${route.path} -> api/${route.file}`);
  }
});