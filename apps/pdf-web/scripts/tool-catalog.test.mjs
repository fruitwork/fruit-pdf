import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { readToolCatalog, SOURCE, toolCatalog } from "./tool-catalog.mjs";

test("the served catalog is the runner's allowlist, well formed", () => {
  const c = readToolCatalog();
  assert.equal(c.catalogVersion, 1);
  assert.equal(c.app, "pdf");
  assert.equal(c.tools.length, 111);
  assert.ok(c.tools.some((t) => t.readOnly) && c.tools.some((t) => !t.readOnly));
  for (const t of c.tools) assert.deepEqual(Object.keys(t), ["name", "readOnly", "description", "inputSchema"]);
  // PW-108: what agents are offered is exactly what the runner accepts.
  assert.deepEqual(c.tools, JSON.parse(readFileSync(SOURCE, "utf8")));
});

test("a malformed allowlist fails the build", () => {
  const ok = { name: "page_count", readOnly: true, description: "Count pages.", inputSchema: { type: "object" } };
  assert.throws(() => toolCatalog([]), /empty/);
  assert.throws(() => toolCatalog([{ ...ok, name: "Page Count" }]), /name/);
  assert.throws(() => toolCatalog([ok, ok]), /twice/);
  assert.throws(() => toolCatalog([{ ...ok, readOnly: "yes" }]), /readOnly/);
  assert.throws(() => toolCatalog([{ ...ok, description: " " }]), /description/);
  assert.throws(() => toolCatalog([{ ...ok, inputSchema: { type: "string" } }]), /inputSchema/);
});
