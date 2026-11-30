import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const cacheFile = ".autodoc-cache.json";

export function documentationKey(file: string, source: string, prompt: object): string {
  return createHash("sha256")
    .update(JSON.stringify([file, source, prompt]))
    .digest("hex");
}

export function loadCache(): Map<string, string> {
  if (!existsSync(cacheFile)) return new Map();

  try {
    const saved = JSON.parse(readFileSync(cacheFile, "utf8")) as {
      version?: number;
      comments?: Record<string, unknown>;
    };

    if (saved.version !== 1 || !saved.comments) {
      throw new Error("Unsupported cache format.");
    }

    return new Map(Object.entries(saved.comments).filter(
      (entry): entry is [string, string] =>
        /^[a-f0-9]{64}$/.test(entry[0]) && typeof entry[1] === "string",
    ));
  } catch {
    console.error("autodoc: Could not read the documentation cache. Starting with an empty cache.");
    return new Map();
  }
}

export function saveCache(cache: Map<string, string>): void {
  const temporaryDirectory = mkdtempSync(".autodoc-cache-");

  try {
    const temporaryFile = join(temporaryDirectory, cacheFile);
    const data = { version: 1, comments: Object.fromEntries(cache) };
    writeFileSync(temporaryFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    renameSync(temporaryFile, cacheFile);
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}
