import { mkdir, stat } from "node:fs/promises";
import { resolveSafePath } from "../../resolveSafePath.js";

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

async function post(req, res, body, context) {
  let target;
  try {
    target = resolveSafePath(context.rootDir, body?.path);
  } catch (error) {
    sendJson(res, 400, { ok: false, error: error.message });
    return;
  }

  let existed = false;
  try {
    const info = await stat(target.absPath);
    if (!info.isDirectory()) {
      sendJson(res, 409, { ok: false, error: `Path already exists as a file: ${target.relPath}` });
      return;
    }
    existed = true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  if (!existed) {
    await mkdir(target.absPath, { recursive: true });
  }

  sendJson(res, existed ? 200 : 201, {
    ok: true,
    path: target.relPath,
    created: !existed
  });
}

export default { post };
