import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mountEndpoints } from "./lib/fileRouter.js";

const packageDir = dirname(fileURLToPath(import.meta.url));
const apiDir = resolve(packageDir, "api");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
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

async function tryServeStatic(publicDir, pathname, res) {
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

export async function createApp({ rootDir = process.cwd() } = {}) {
  const resolvedRootDir = resolve(rootDir);
  const publicDir = resolve(resolvedRootDir, "public");
  const routes = [];
  const app = {
    get: (path, handler) => routes.push({ method: "GET", path, handler }),
    post: (path, handler) => routes.push({ method: "POST", path, handler }),
    put: (path, handler) => routes.push({ method: "PUT", path, handler }),
    delete: (path, handler) => routes.push({ method: "DELETE", path, handler })
  };

  const discoveredRoutes = await mountEndpoints({
    app,
    baseDir: apiDir,
    prefix: "/api",
    context: { rootDir: resolvedRootDir }
  });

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
      if (req.method === "GET" && await tryServeStatic(publicDir, url.pathname, res)) return;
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

  return { server, rootDir: resolvedRootDir, routes: discoveredRoutes };
}

export async function startServer({ rootDir = process.cwd(), port = Number(process.env.PORT || 3005) } = {}) {
  const { server, rootDir: resolvedRootDir, routes: discoveredRoutes } = await createApp({ rootDir });
  return new Promise((resolveStart, rejectStart) => {
    server.once("error", rejectStart);
    server.listen(port, () => {
      server.off("error", rejectStart);
      const addr = server.address();
      const activePort = typeof addr === "object" && addr ? addr.port : port;
      console.log(`Server listening on http://localhost:${activePort}`);
      console.log(`Target rootDir: ${resolvedRootDir}`);
      for (const route of discoveredRoutes) {
        console.log(`  ${route.method.padEnd(6)} ${route.path} -> api/${route.file}`);
      }
      resolveStart({ server, port: activePort, rootDir: resolvedRootDir, routes: discoveredRoutes });
    });
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  await startServer();
}