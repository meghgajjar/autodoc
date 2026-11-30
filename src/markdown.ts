import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export type DocumentedFile = {
  path: string;
  entries: Array<{ signature: string; comment: string }>;
};

function codeBlock(text: string, language: string): string {
  const runs = text.match(/`+/g) ?? [];
  const fence = "`".repeat(Math.max(3, ...runs.map((run) => run.length + 1)));
  return `${fence}${language}\n${text}\n${fence}`;
}

export function writeMarkdown(output: string, files: DocumentedFile[]): void {
  const sections = ["# AutoDoc"];

  for (const file of files) {
    sections.push(`## ${file.path}`);
    const language = file.path.endsWith(".js") ? "javascript" : "typescript";

    for (const { signature, comment } of file.entries) {
      sections.push(codeBlock(`${comment}\n${signature}`, language));
    }
  }

  const destination = resolve(output);
  const temporaryDirectory = mkdtempSync(join(dirname(destination), ".autodoc-"));

  try {
    const temporaryFile = join(temporaryDirectory, "docs.md");
    writeFileSync(temporaryFile, `${sections.join("\n\n")}\n`, "utf8");
    renameSync(temporaryFile, destination);
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}
