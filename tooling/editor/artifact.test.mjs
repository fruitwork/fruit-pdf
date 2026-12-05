// tooling/editor/artifact.mjs: the source hash and the packed bundle pdf-web pins.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { sha256, sourceHash } from "./artifact.mjs";

const script = fileURLToPath(new URL("./artifact.mjs", import.meta.url));

test("the source hash is 32 hex characters and stable", () => {
  const a = sourceHash();
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(sourceHash(), a);
});

test("pack brotlis the wasm, tars the bundle and reports its digest", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-"));
  const input = path.join(dir, "in");
  fs.mkdirSync(input);
  const wasm = Buffer.alloc(4096, 7);
  fs.writeFileSync(path.join(input, "fruit_pdf_bridge_bg.wasm"), wasm);
  fs.writeFileSync(path.join(input, "fruit_pdf_bridge.js"), "export {};\n");
  const out = path.join(dir, "out");
  const lines = execFileSync("node", [script, "pack", "--in", input, "--out", out], { encoding: "utf8" }).trim().split("\n");
  const result = JSON.parse(lines.at(-1));
  assert.equal(result.sourceHash, sourceHash());
  assert.equal(result.asset, `editor-${result.sourceHash}.tar.gz`);
  const tarball = path.join(out, result.asset);
  assert.equal(sha256(fs.readFileSync(tarball)), result.sha256);
  assert.equal(fs.readFileSync(`${tarball}.sha256`, "utf8"), `${result.sha256}  ${result.asset}\n`);
  const x = path.join(dir, "x");
  fs.mkdirSync(x);
  execFileSync("tar", ["-xzf", tarball, "-C", x]);
  assert.deepEqual(fs.readdirSync(x).sort(), ["fruit_pdf_bridge.js", "fruit_pdf_bridge_bg.wasm.br"]);
  assert.deepEqual(zlib.brotliDecompressSync(fs.readFileSync(path.join(x, "fruit_pdf_bridge_bg.wasm.br"))), wasm);
});
