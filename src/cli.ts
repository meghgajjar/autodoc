#!/usr/bin/env node
import { relative } from "node:path";
import { Command, Option } from "commander";
import { documentationKey, loadCache, saveCache } from "./cache.js";
import { generateJsdoc, generateJsdocBatch } from "./ollama.js";
import { writeMarkdown, type DocumentedFile } from "./markdown.js";
import { parseFiles } from "./parser.js";
import { buildJsdocPrompt } from "./prompt.js";
import { findSourceFiles } from "./walker.js";

type CliOptions = {
  json?: boolean;
  prompt?: string;
  generate?: string;
  generateAll?: boolean;
  output?: string;
  incremental?: boolean;
};

await new Command()
  .name("autodoc")
  .description("Generate documentation for JavaScript and TypeScript codebases.")
  .argument("<path>", "file or directory to scan")
  .option("--incremental", "reuse comments for unchanged symbols")
  .option("--output <file>", "write Markdown when using --generate-all")
  .option("--json", "print the extracted code structure as JSON")
  .addOption(
    new Option("--prompt <name>", "preview JSDoc input for one class, function, or method")
      .conflicts("json"),
  )
  .addOption(
    new Option("--generate <name>", "generate JSDoc locally for one class, function, or method")
      .conflicts(["json", "prompt"]),
  )
  .addOption(
    new Option("--generate-all", "generate JSDoc locally for classes, functions, and methods in a file or directory")
      .conflicts(["json", "prompt", "generate"]),
  )
  .action(async (path: string, options: CliOptions) => {
    try {
      const files = parseFiles(findSourceFiles(path)).map((file) => ({
        ...file,
        path: relative(process.cwd(), file.path),
      }));

      if (options.output && !options.generateAll) {
        throw new Error("Use --output with --generate-all.");
      }

      if (options.incremental && !options.generateAll) {
        throw new Error("Use --incremental with --generate-all.");
      }

      if (options.generateAll) {
        const cache = options.incremental ? loadCache() : undefined;
        let reusedCount = 0;
        let generatedCount = 0;
        const documentedFiles: DocumentedFile[] = [];

        for (const file of files) {
          const { symbols } = file;
          if (symbols.length === 0) continue;

          const entries = symbols.map((symbol) => {
            const prompt = buildJsdocPrompt(symbol);
            const key = documentationKey(file.path, symbol.source, prompt);
            return { signature: symbol.signature, prompt, key, cached: cache?.get(key) };
          });

          const pending = entries.filter((entry) => entry.cached === undefined);
          const generated = await generateJsdocBatch(pending.map((entry) => entry.prompt));
          generatedCount += generated.length;
          reusedCount += entries.length - pending.length;

          let nextGenerated = 0;
          documentedFiles.push({
            path: file.path,
            entries: entries.map(({ signature, key, cached }) => {
              const comment = cached ?? generated[nextGenerated++];
              cache?.set(key, comment);
              return { signature, comment };
            }),
          });
        }

        if (documentedFiles.length === 0) {
          console.log("No classes, functions, or methods found.");
          return;
        }

        if (options.output) {
          writeMarkdown(options.output, documentedFiles);
          console.log(`Wrote ${options.output}`);
        }

        if (cache) {
          saveCache(cache);
          console.error(`AutoDoc: ${generatedCount} generated, ${reusedCount} reused.`);
        }

        if (options.output) return;

        for (const file of documentedFiles) {
          console.log(file.path);
          for (const entry of file.entries) {
            console.log(`\n${entry.signature}\n${entry.comment}`);
          }
          console.log();
        }
        return;
      }

      const name = options.generate ?? options.prompt;
      if (name) {
        const matches = files.flatMap((file) => file.symbols).filter(
          (symbol) => symbol.name === name,
        );
        const [symbol] = matches;

        if (matches.length !== 1 || !symbol) {
          throw new Error(`Expected one class, function, or method named "${name}".`);
        }

        const prompt = buildJsdocPrompt(symbol);
        console.log(options.generate
          ? await generateJsdoc(prompt)
          : JSON.stringify(prompt, null, 2));
        return;
      }

      if (options.json) {
        console.log(JSON.stringify(files, null, 2));
        return;
      }

      for (const file of files) {
        console.log(file.path);
        for (const symbol of file.symbols) {
          console.log(`  ${symbol.signature}`);
        }
      }
    } catch (error) {
      console.error(`autodoc: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  })
  .parseAsync();
