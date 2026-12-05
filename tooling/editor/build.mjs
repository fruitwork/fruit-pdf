#!/usr/bin/env node
// `pnpm editor:build`: the editor bundle (crates/fruit-pdf-bridge for wasm32) and its budget report.
//
//   cargo build --profile web --target wasm32-unknown-unknown -p fruit-pdf-bridge
//   wasm-bindgen --target web … --out-dir dist/editor
//   sizes: raw, gzip -9, brotli 11 (lgwin 24) per file; the wasm's brotli size against the budget
//
// The budget is Pagewell's measured first load (risks FP-G, PW-C): 10,666,672 B brotli. It is a
// regression baseline, not the ≤ 8 MB goal: any growth fails. Lowering it is its own change.
//
//   node tooling/editor/build.mjs [--skip-build] [--out dist/editor] [--summary <file>]
//
// Node only; cargo and wasm-bindgen (=0.2.129, as Cargo.lock pins) on PATH.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export const BUDGET_BROTLI_BYTES = 10_666_672;
const CRATE = "fruit-pdf-bridge";
const WASM = "target/wasm32-unknown-unknown/web/fruit_pdf_bridge.wasm";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const out = opt("out", "dist/editor");
const summary = opt("summary", process.env.GITHUB_STEP_SUMMARY);

const run = (cmd, argv) => execFileSync(cmd, argv, { stdio: "inherit" });

export function sizes(bytes) {
  const brotli = zlib.brotliCompressSync(bytes, {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
      [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: bytes.length,
    },
  }).length;
  return { raw: bytes.length, gzip: zlib.gzipSync(bytes, { level: 9 }).length, brotli };
}

function main() {
  if (!args.includes("--skip-build")) {
    run("cargo", ["build", "--profile", "web", "--locked", "--target", "wasm32-unknown-unknown", "-p", CRATE]);
    fs.rmSync(out, { recursive: true, force: true });
    run("wasm-bindgen", ["--target", "web", "--remove-name-section", "--remove-producers-section", "--out-dir", out, WASM]);
  }
  const rows = fs
    .readdirSync(out, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => d.name)
    .sort()
    .map((f) => ({ f, ...sizes(fs.readFileSync(path.join(out, f))) }));
  const wasm = rows.find((r) => r.f.endsWith("_bg.wasm"));
  if (!wasm) throw new Error(`no *_bg.wasm in ${out}`);
  const over = wasm.brotli - BUDGET_BROTLI_BYTES;
  const lines = [
    "### Editor bundle",
    "| file | raw | gzip -9 | brotli 11 |",
    "|---|---:|---:|---:|",
    ...rows.map((r) => `| ${r.f} | ${r.raw} | ${r.gzip} | ${r.brotli} |`),
    "",
    `Budget (Pagewell's measured first load, FP-G): ${BUDGET_BROTLI_BYTES} B brotli. ` +
      (over > 0 ? `**Over by ${over} B: fails.**` : `Within it by ${-over} B.`),
  ];
  console.log(lines.join("\n"));
  if (summary) fs.appendFileSync(summary, lines.join("\n") + "\n");
  if (over > 0) process.exit(1);
}

main();
