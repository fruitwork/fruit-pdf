// Fruit PDF's tool catalog (FP3): the engine tools the pdf-runner may run on a stored document,
// served at /tools.json for fruit-core's MCP gateway (the manifest's tools.catalog, FC5).
//
// The source is containers/pdf-runner/engine-tools.json, the allowlist tooling/engine-tools
// generates from PdfCraft's catalog (PW-107): the runner refuses any other name, so the catalog
// and the runner cannot disagree.
//
//   { "catalogVersion": 1, "app": "pdf", "tools": [{ name, readOnly, description, inputSchema }] }
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CATALOG_VERSION = 1;
export const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../containers/pdf-runner/engine-tools.json");
const NAME = /^[a-z][a-z0-9_]{0,63}$/;

/** The catalog to serve, or an Error naming the first tool that is not well formed. */
export function toolCatalog(tools) {
  if (!Array.isArray(tools) || tools.length === 0) throw new Error("the engine-tool allowlist is empty");
  const seen = new Set();
  for (const [i, t] of tools.entries()) {
    const at = `tools[${i}]`;
    if (!t || typeof t !== "object") throw new Error(`${at}: not an object`);
    if (typeof t.name !== "string" || !NAME.test(t.name)) throw new Error(`${at}.name: not a tool name`);
    if (seen.has(t.name)) throw new Error(`${at}.name: ${t.name} twice`);
    seen.add(t.name);
    if (typeof t.readOnly !== "boolean") throw new Error(`${at}.readOnly: not a boolean`);
    if (typeof t.description !== "string" || t.description.trim() === "") throw new Error(`${at}.description: empty`);
    if (!t.inputSchema || typeof t.inputSchema !== "object" || t.inputSchema.type !== "object") throw new Error(`${at}.inputSchema: not an object schema`);
  }
  return {
    catalogVersion: CATALOG_VERSION,
    app: "pdf",
    tools: tools.map(({ name, readOnly, description, inputSchema }) => ({ name, readOnly, description, inputSchema })),
  };
}

export function readToolCatalog(file = SOURCE) {
  return toolCatalog(JSON.parse(fs.readFileSync(file, "utf8")));
}
