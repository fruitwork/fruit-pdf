// fruit-app.yaml and the local check tooling/app/register.mjs makes before core validates it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadManifest } from "./register.mjs";

const text = readFileSync(new URL("../../fruit-app.yaml", import.meta.url), "utf8");

test("the committed manifest loads, opens PDFs and points at pdf-web", () => {
  const r = loadManifest(text);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.manifest.id, "pdf");
  assert.deepEqual(r.manifest.fileTypes[0].extensions, ["pdf"]);
  assert.equal(r.manifest.routes.editor, "https://fruit-pdf-web-{env}.fruitwork.workers.dev/edit/{docId}?org={orgId}");
  // No binding before its worker exists: core would mark the app unavailable.
  assert.deepEqual(r.manifest.bindings, {});
  // FP5: the editor's tools, for the person's agents through the live session.
  assert.deepEqual(r.manifest.tools, { catalog: "https://fruit-pdf-web-{env}.fruitwork.workers.dev/tools.json", executors: ["session"] });
});

test("tools: an https catalog, known executors, and the cloud only with a runner", () => {
  const base = readFileSync(new URL("../../fruit-app.yaml", import.meta.url), "utf8").replace(/tools:[\s\S]*$/, "");
  const withTools = (t) => loadManifest(`${base}tools: ${JSON.stringify(t)}\n`);
  assert.equal(withTools({ catalog: "https://x/tools.json", executors: ["session"] }).ok, true);
  assert.equal(withTools({ catalog: "http://x/tools.json", executors: ["session"] }).ok, false);
  assert.equal(withTools({ catalog: "https://x/tools.json", executors: ["phone"] }).ok, false);
  assert.match(withTools({ catalog: "https://x/tools.json", executors: ["cloud"] }).errors.join(), /bindings.runner/);
});

test("a broken manifest is refused before core sees it", () => {
  assert.equal(loadManifest("id: [").ok, false);
  const r = loadManifest("manifestVersion: 2\nid: sample\nroutes: { editor: http://x }\n");
  assert.equal(r.ok, false);
  assert.equal(r.errors.length, 5);
});
