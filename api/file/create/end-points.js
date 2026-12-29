import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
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

  const content = body?.content === undefined ? "" : body.content;
  if (typeof content !== "string") {
    sendJson(res, 400, { ok: false, error: "Body field 'content' must be a string." });
    return;
  }

  await mkdir(dirname(target.absPath), { recursive: true });

  try {
    await writeFile(target.absPath, content, { encoding: "utf8", flag: "wx" });
    sendJson(res, 201, {
      ok: true,
      path: target.relPath,
      created: true
    });
  } catch (error) {
    if (error.code === "EEXIST") {
      const info = await stat(target.absPath);
      if (info.isDirectory()) {
        sendJson(res, 409, { ok: false, error: `Path already exists as a directory: ${target.relPath}` });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        path: target.relPath,
        created: false
      });
      return;
    }
    throw error;
  }
}

export default { post };
