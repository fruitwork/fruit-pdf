#!/usr/bin/env node
// pdf-web's build: fetch the editor bundle this app pins, verify it, and write dist/.
//
// The Rust lane builds the bundle (crates/fruit-pdf-bridge) on main and publishes it,
// content-addressed by the hash of the Rust sources, on this repository's rolling
// `editor-artifacts` release (tooling/editor/artifact.mjs). editor-artifact.pin.json names the
// asset (url, sha256, sourceHash); a deploy never compiles Rust.
//
//   build [--root <repo>]   fetch the pinned bundle, verify it, and write dist/: the page, the
//                           bundle under pkg/<hash>/, the generated fixtures and tools.json
//
// Node + the system `tar` and `git`. No dependencies.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

import { MAX_ASSET, RELEASE, sha256, sourceHash as hashSources } from "../../../tooling/editor/artifact.mjs";
import { fixturePdf } from "./fixture.mjs";
import { readToolCatalog } from "./tool-catalog.mjs";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PIN = path.join(APP, "editor-artifact.pin.json");
/** Where a pin may point: this repository's own release, nowhere else. */
const PIN_URL = /^https:\/\/github\.com\/fruitwork\/fruit-pdf\/releases\/download\/editor-artifacts\/editor-([0-9a-f]{32})\.tar\.gz$/;

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback;
}

function fail(message) {
  console.error(`✕ editor-artifact: ${message}`);
  process.exit(1);
}

function repoRoot() {
  return path.resolve(arg("root", path.join(APP, "../..")));
}

/** Whether a pin is well formed and names this repository's release asset for its own hash. */
export function checkPin(pin) {
  for (const k of ["url", "sha256", "sourceHash"]) if (!pin?.[k]) return `${path.basename(PIN)} has no ${k}`;
  if (!/^[0-9a-f]{32}$/.test(pin.sourceHash)) return "sourceHash must be 32 hex characters";
  if (!/^[0-9a-f]{64}$/.test(pin.sha256)) return "sha256 must be 64 hex characters";
  const m = pin.url.match(PIN_URL);
  if (!m) return `url must be an asset of fruitwork/fruit-pdf's ${RELEASE} release`;
  if (m[1] !== pin.sourceHash) return "url and sourceHash name different bundles";
  return null;
}

async function fetchVerified(pin) {
  const cache = path.join(APP, ".artifact-cache", `${pin.sha256}.tar.gz`);
  if (fs.existsSync(cache) && sha256(fs.readFileSync(cache)) === pin.sha256) return cache;
  const res = await fetch(pin.url, { redirect: "follow" });
  if (!res.ok) fail(`fetching ${pin.url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const got = sha256(buf);
  if (got !== pin.sha256) fail(`sha256 mismatch for ${pin.url}: pinned ${pin.sha256}, got ${got}`);
  fs.mkdirSync(path.dirname(cache), { recursive: true });
  fs.writeFileSync(cache, buf);
  return cache;
}

async function build() {
  if (!fs.existsSync(PIN)) fail(`no ${path.basename(PIN)}: pin a bundle the Rust lane published on the ${RELEASE} release`);
  const pin = JSON.parse(fs.readFileSync(PIN, "utf8"));
  const bad = checkPin(pin);
  if (bad) fail(bad);

  try {
    const now = hashSources(repoRoot());
    if (now !== pin.sourceHash) console.warn(`! editor-artifact: the Rust sources now hash to ${now}; the pinned bundle was built from ${pin.sourceHash}. Re-pin after the Rust lane publishes.`);
  } catch {
    // Not a git checkout (a packed build): the pin is the source of truth.
  }

  const tarball = await fetchVerified(pin);
  const dist = path.join(APP, "dist");
  fs.rmSync(dist, { recursive: true, force: true });
  const pkg = path.join(dist, "pkg", pin.sourceHash);
  fs.mkdirSync(pkg, { recursive: true });
  execFileSync("tar", ["-xzf", tarball, "-C", pkg]);

  // The engine's size once decompressed (what the page counts as it streams in, PW-116).
  const wasmBr = fs.readdirSync(pkg).find((f) => f.endsWith(".wasm.br"));
  const wasmBytes = wasmBr ? zlib.brotliDecompressSync(fs.readFileSync(path.join(pkg, wasmBr))).length : 0;

  for (const f of fs.readdirSync(path.join(APP, "public"))) {
    const src = path.join(APP, "public", f);
    const text = f.endsWith(".html") ? fs.readFileSync(src, "utf8").replaceAll("__PKG__", pin.sourceHash).replaceAll("__WASM_BYTES__", String(wasmBytes)) : null;
    if (text !== null) fs.writeFileSync(path.join(dist, f), text);
    else fs.cpSync(src, path.join(dist, f), { recursive: true });
  }

  fs.mkdirSync(path.join(dist, "fixtures"), { recursive: true });
  fs.writeFileSync(path.join(dist, "fixtures", "fixture.pdf"), fixturePdf(100));
  // The tool catalog fruit-core's MCP gateway reads (the manifest's tools.catalog, FP3).
  fs.writeFileSync(path.join(dist, "tools.json"), JSON.stringify(readToolCatalog()));

  for (const f of walk(dist)) {
    const size = fs.statSync(f).size;
    if (size > MAX_ASSET) fail(`${path.relative(dist, f)} is ${size} B, over the Static Assets limit`);
  }
  console.log(`✓ editor-artifact: dist/ built from bundle ${pin.sourceHash}`);
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "build") await build();
  else fail("usage: editor-artifact.mjs build");
}
