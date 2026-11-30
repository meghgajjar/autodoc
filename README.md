# AutoDoc

AutoDoc is a TypeScript CLI that scans JavaScript and TypeScript code and generates JSDoc for classes, functions, and methods. It uses ts-morph for parsing and a local Ollama model for generation.

## Run locally

Install Node.js and Ollama. Open Ollama, then run:

```bash
ollama pull qwen2.5-coder:3b
npm ci
npm run build
```

Preview the extracted structure or generate one comment:

```bash
npm start --silent -- ./examples --json
npm start --silent -- ./examples/pricing.ts --generate subtotal
```

Generate Markdown for a directory and reuse comments for unchanged symbols:

```bash
npm start --silent -- ./examples --generate-all --incremental --output DOCS.md
```

Run the last command twice to see the cache reuse unchanged comments. Review generated descriptions before relying on them.

## Package locally

Run `npm pack` to build an installable tarball. Install it with `npm install /path/to/autodoc-1.0.0.tgz`, then run `npx autodoc ./src --generate-all --output DOCS.md` from the project where you installed it.
