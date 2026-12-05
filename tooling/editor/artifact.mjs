#!/usr/bin/env node
// The editor bundle, built once by the Rust lane and pinned by apps/pdf-web (from Pagewell's
// apps/editor-web/scripts/editor-artifact.mjs).
//
// Compiling PdfCraft's egui app to wasm takes the better part of an hour, so deploys never do:
// the Rust lane builds it on main and publishes it, content-addressed by the hash of the Rust
// sources, on one rolling `editor-artifacts` release of this repository. pdf-web pins the asset it
// serves (url, sha256, sourceHash) and its build fetches and verifies it (FP2).
//
//   hash [--root <repo>]                        the hash of the Rust sources the bundle is built from
//   pack --in <wasm-bindgen out dir> --out <dir> brotli the wasm (Static Assets take files ≤ 25 MiB;
//        [--root <repo>]                        the worker serves it Content-Encoding br) and tar it
//                                               as editor-<hash>.tar.gz (+ .sha256); the last line
//                                               printed is {asset, sha256, sourceHash}
//
// Node, the system `tar` and `git`. No dependencies.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

export const RELEASE = "editor-artifacts";
/** What decides the editor bundle, relative to the repo root. */
export const SOURCES = ["Cargo.toml", "Cargo.lock", "rust-toolchain.toml", ".cargo", "crates", "vendor/pdfcraft"];
/** Workers Static Assets' per-file limit. */
export const MAX_ASSET = 25 * 1024 * 1024;

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback;
}

function fail(message) {
  console.error(`✕ editor artifact: ${message}`);
  process.exit(1);
}

export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** The hash of the committed Rust sources (git's tree entries, so it is the same on any clone). */
export function sourceHash(root = REPO) {
  const tree = execFileSync("git", ["-C", root, "ls-tree", "--full-tree", "-r", "HEAD", "--", ...SOURCES], { encoding: "utf8", maxBuffer: 256 << 20 });
  if (!tree.trim()) throw new Error(`no Rust sources at HEAD in ${root}`);
  return sha256(tree).slice(0, 32);
}

function pack() {
  const root = path.resolve(arg("root", REPO));
  const input = path.resolve(arg("in") ?? fail("--in is required"));
  const out = path.resolve(arg("out") ?? fail("--out is required"));
  const hash = sourceHash(root);
  const stage = path.join(out, `editor-${hash}`);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  fs.cpSync(input, stage, { recursive: true });
  for (const f of fs.readdirSync(stage).filter((f) => f.endsWith(".wasm"))) {
    const raw = fs.readFileSync(path.join(stage, f));
    const br = zlib.brotliCompressSync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length },
    });
    if (br.length > MAX_ASSET) fail(`${f}.br is ${br.length} B, over the ${MAX_ASSET} B Static Assets limit`);
    fs.writeFileSync(path.join(stage, `${f}.br`), br);
    fs.rmSync(path.join(stage, f));
    console.log(`${f}: raw ${raw.length} B, brotli ${br.length} B`);
  }
  const tarball = path.join(out, `editor-${hash}.tar.gz`);
  execFileSync("tar", ["-czf", tarball, "-C", stage, "."]);
  const digest = sha256(fs.readFileSync(tarball));
  fs.writeFileSync(`${tarball}.sha256`, `${digest}  ${path.basename(tarball)}\n`);
  console.log(JSON.stringify({ asset: path.basename(tarball), sha256: digest, sourceHash: hash }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  if (cmd === "hash") console.log(sourceHash(path.resolve(arg("root", REPO))));
  else if (cmd === "pack") pack();
  else fail("usage: artifact.mjs hash|pack");
}
