import { lstatSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const skippedDirectories = new Set([".git", "node_modules", "dist"]);
const sourceExtensions = new Set([".js", ".ts"]);

function isSourceFile(path: string): boolean {
  return sourceExtensions.has(extname(path)) && !path.endsWith(".d.ts");
}

function walk(directory: string, files: string[]): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);

    if (entry.isDirectory() && !skippedDirectories.has(entry.name)) {
      walk(path, files);
    } else if (entry.isFile() && isSourceFile(path)) {
      files.push(path);
    }
  }
}

export function findSourceFiles(target: string): string[] {
  const path = resolve(target);
  const entry = lstatSync(path);

  if (entry.isDirectory()) {
    const files: string[] = [];
    walk(path, files);
    return files.sort();
  }

  if (entry.isFile() && isSourceFile(path)) {
    return [path];
  }

  throw new Error("Expected a .js file, a .ts source file, or a directory.");
}
