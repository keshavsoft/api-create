import { relative, resolve, sep } from "node:path";

export function resolveSafePath(rootDir, rawPath) {
  if (typeof rawPath !== "string" || !rawPath.trim()) {
    throw new Error("Body field 'path' is required.");
  }

  const resolvedRoot = resolve(rootDir);
  const cleaned = rawPath.trim().replaceAll("\\", "/").replace(/^\/+/, "");
  const absPath = resolve(resolvedRoot, cleaned);

  if (absPath !== resolvedRoot && !absPath.startsWith(resolvedRoot + sep)) {
    throw new Error("Path escapes rootDir.");
  }

  const relPath = relative(resolvedRoot, absPath).replaceAll("\\", "/");
  if (!relPath) {
    throw new Error("Cannot target rootDir directly.");
  }

  return { absPath, relPath };
}
