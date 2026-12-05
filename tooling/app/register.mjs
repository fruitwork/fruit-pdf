#!/usr/bin/env node
// Registers fruit-app.yaml with fruit-core's app registry (FC3), as this repository's deploy.
//
//   node tooling/app/register.mjs --env stage [--api https://fruit-core-api-edge-stage.fruitwork.workers.dev] [--check]
//
// The manifest is parsed from YAML and checked here for its shape (fruit-core validates it in full
// and answers 422 with every error; @fruit/contracts' validateAppManifest joins this check once
// fruit-core's contracts release is published, fruit-core WAITING W1). Registration needs a GitHub
// Actions OIDC token for fruitwork/fruit-pdf on main with audience fruit-core-<env> (core's
// APP_DEPLOYERS lets this repository register "pdf"). The token is never printed. --check stops
// after the local check.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

import { readToolCatalog } from "../../apps/pdf-web/scripts/tool-catalog.mjs";

const ROOT = new URL("../../", import.meta.url);

/** The manifest as JSON, or the problems found before core sees it. */
export function loadManifest(text) {
  let manifest;
  try {
    manifest = parse(text);
  } catch (e) {
    return { ok: false, errors: [`fruit-app.yaml is not YAML: ${e.message}`] };
  }
  const errors = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return { ok: false, errors: ["the manifest must be a mapping"] };
  if (manifest.manifestVersion !== 1) errors.push("manifestVersion must be 1");
  if (manifest.id !== "pdf") errors.push("id must be pdf (this repository registers the PDF app)");
  if (typeof manifest.name !== "string" || !manifest.name) errors.push("name is required");
  if (!Array.isArray(manifest.fileTypes) || !manifest.fileTypes.length) errors.push("fileTypes must list at least one type");
  if (manifest.tools !== undefined) {
    const t = manifest.tools;
    if (!t || typeof t !== "object" || typeof t.catalog !== "string" || !t.catalog.startsWith("https://")) errors.push("tools.catalog must be an https URL");
    if (!Array.isArray(t?.executors) || !t.executors.length || t.executors.some((x) => x !== "cloud" && x !== "session")) errors.push("tools.executors must list cloud and/or session");
    if (t?.executors?.includes("cloud") && !manifest.bindings?.runner) errors.push("bindings.runner is required for the cloud executor");
  }
  const editor = manifest.routes?.editor;
  if (typeof editor !== "string" || !editor.startsWith("https://") || !editor.includes("{docId}")) errors.push("routes.editor must be an https URL with {docId}");
  return errors.length ? { ok: false, errors } : { ok: true, manifest };
}

async function deployToken(env) {
  if (process.env.FRUIT_DEPLOY_TOKEN) return process.env.FRUIT_DEPLOY_TOKEN;
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const bearer = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!url || !bearer) return null;
  const res = await fetch(`${url}&audience=fruit-core-${env}`, { headers: { authorization: `Bearer ${bearer}` } });
  if (!res.ok) throw new Error(`OIDC token request failed: ${res.status}`);
  return (await res.json()).value;
}

async function main() {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i >= 0 ? process.argv[i + 1] : fallback;
  };
  const env = arg("env", "stage");
  if (!["stage", "prod"].includes(env)) throw new Error("--env is stage or prod");
  const api = arg("api", `https://fruit-core-api-edge-${env}.fruitwork.workers.dev`).replace(/\/$/, "");
  const loaded = loadManifest(readFileSync(new URL("fruit-app.yaml", ROOT), "utf8"));
  if (!loaded.ok) {
    for (const e of loaded.errors) console.error(`✗ ${e}`);
    process.exit(1);
  }
  console.log(`✓ fruit-app.yaml: ${loaded.manifest.name} (${loaded.manifest.id})`);
  if (process.argv.includes("--check")) return;

  const token = await deployToken(env);
  if (!token) {
    console.error("✗ no deploy identity (GitHub Actions OIDC with id-token: write, or FRUIT_DEPLOY_TOKEN)");
    process.exit(1);
  }
  const res = await fetch(`${api}/v1/admin/apps/pdf/manifest`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(loaded.manifest),
  });
  const body = await res.json().catch(() => null);
  if (res.status === 422) {
    for (const e of body?.error?.details?.manifest ?? []) console.error(`✗ ${e.path}: ${e.message}`);
    process.exit(1);
  }
  if (!res.ok) {
    console.error(`✗ registration failed: ${res.status} ${body?.error?.code ?? ""} ${body?.error?.message ?? ""}`);
    process.exit(1);
  }
  console.log(`✓ registered in ${env} (${body?.data?.changed === false ? "unchanged" : "updated"})`);

  // The tool catalog (FC5), uploaded by the same identity after the manifest: core cannot fetch
  // the editor's /tools.json itself (workers.dev to workers.dev), so it gets the same document.
  if (loaded.manifest.tools) {
    const catalog = readToolCatalog();
    const up = await fetch(`${api}/v1/admin/apps/pdf/catalog`, {
      method: "PUT",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(catalog),
    });
    const upBody = await up.json().catch(() => null);
    if (up.status === 422) {
      for (const e of upBody?.error?.details?.catalog ?? []) console.error(`✗ catalog ${e.path}: ${e.message}`);
      process.exit(1);
    }
    if (!up.ok) {
      console.error(`✗ catalog upload failed: ${up.status} ${upBody?.error?.code ?? ""} ${upBody?.error?.message ?? ""}`);
      process.exit(1);
    }
    console.log(`✓ tool catalog: ${catalog.tools.length} tools (${upBody?.data?.changed === false ? "unchanged" : "updated"})`);
  }

  const listed = ((await (await fetch(`${api}/v1/apps`)).json())?.data?.apps ?? []).find((a) => a.id === "pdf");
  if (!listed) {
    console.error("✗ the PDF app is not in GET /v1/apps after registering");
    process.exit(1);
  }
  console.log(`✓ GET /v1/apps lists it: ${listed.status}${listed.reason ? ` (${listed.reason})` : ""}; editor ${listed.routes?.editor}`);
  if (listed.status !== "available") process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
