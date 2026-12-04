# Epic: fruit-pdf-app (FP)

**Fruit PDF is the first Fruit.work app: the PdfCraft editor in the browser, a sandboxed PDF runner for heavy jobs, simple electronic signatures and the PDF tool catalog — with no identity, org, billing or drive of its own. Today all of this lives inside Pagewell, welded to its platform. This epic moves it into `fruit-pdf`, plugs it into `fruit-core` through a manifest, service bindings and released contracts, and proves that nothing Pagewell's users could do is lost: every Pagewell suite passes against Fruit stage at Pagewell's recorded counts.**

When it ships, a member opens a PDF from the Fruit drive and edits it in `pdf.fruit.work` without a second sign-in, runs merge, split, OCR, compress, redact and the other jobs through core's jobs-worker on credits, sends documents for signature on `sign.fruit.work`, and lets Claude run PDF tools either in the cloud or straight in their open editor tab.

## Status

| Field | Value |
|-------|-------|
| Status | In progress (FP0 ✅) |
| Cluster | **FP** (FP0–FP8) · Orunbase epic `fruit-pdf-app` = EP-2 (`epc_M8VHPWN3`) in workspace `fruit-pdf` (`ws_PZ26XB18`) |
| Owner(s) | `apps/pdf-web` (editor, signing page, app pages) · `apps/pdf-app-worker` (manifest, app API, sign) · `apps/pdf-runner-worker` + `containers/pdf-runner` (jobs) · `crates/fruit-pdf-bridge` · `vendor/pdfcraft` · `packages/pdf-db` |
| Builds on | `cirrus-baseline` `baseline-v29` (wiring only; its platform workers are removed in FP1), derived from `vijayakrishnans/pagewell@d0dcc906862d56b7b2b0ce269b1d725ecd00ab2e` (Apache-2.0); PdfCraft `v0.22.0` (`ac140f80…`); fruit-core contracts by release |
| Changes | Imports Pagewell's editor, runner, e-sign and tool catalog; replaces Pagewell's platform with calls to fruit-core. Pagewell itself is untouched. |
| Decisions locked | (1) No identity, org, billing or drive here — fruit-core owns them. (2) App data (envelopes, signers, fields, evidence) in this repo's own D1, keyed by core `org_id` + `doc_id`. (3) Contracts consumed only as released `contracts-v*` tarballs, pinned by integrity. (4) `PDF_APP_NAME` is one constant (`Fruit PDF`, placeholder). (5) A **new** Fruit signing ID; Pagewell's is never copied. |
| Gate | FP1 is invisible (the app skeleton). FP2 is the first user-visible change (the editor opens a drive document through core). |
| Shipped as | |

## Read order

1. `design.md` — the app, its manifest, its data, its seams with core
2. `implementation-plan.md` — FP0–FP8 and what "done" means for each
3. `risks-and-open-questions.md` — FP-A… and Pagewell's carried risks
4. `IMPLEMENTATION-STATUS.md` — what actually shipped
5. `feature-matrix.md` — Pagewell status (frozen) vs Fruit status (live)
6. `MOVE-MAP.md` / `move-map.json`, `REHOMED.md`, `BACKLOG.md`, `inherited-departures.md`
7. `inherited/` — Pagewell's epic at `d0dcc906`, history only

The paired platform epic is `fruit-core-suite-platform` (FC) in `fruitwork/fruit-core`.

## Milestones at a glance

| Milestone | What it lands | Done when |
|---|---|---|
| FP0 — the spec | this doc set, `inherited/`, feature matrix, move map; a listing-ready public repo (FP-1, FP-2) | `task_get FP-1`, `FP-2` read `done` |
| FP1 — app skeleton | platform workers stripped, wiring kept as the app's own, `vendor/pdfcraft` subtree at `v0.22.0` with P1/P2, Rust workspace, `fruit-pdf-bridge` implementing `fruit-host` | `cargo test`, the wasm build and the brand check pass; only app workers remain |
| FP2 — editor + import | `pdf-web`, runner container + worker, sign module, tool catalog; wired to core by `@fruit/app-sdk` + bindings; `fruit-app.yaml` registered | the editor opens, edits and saves a drive document on stage through core; the manifest shows in core's launcher |
| FP3 — jobs + tools through core | every Pagewell operation behind core's jobs-worker | `jobs-stage`, `runner-cold-stage`, `mcp-jobs-stage` pass through core's gateway |
| FP4 — e-sign on Fruit | envelopes in the pdf D1, signing page on `sign.`, new signing ID, evidence chain, admin listing | `sign-stage` to completed; sealed PDF validates under `pdfsig`; tamper detected |
| FP5 — live-session executor | the tab registers with `DocRoom` and runs relayed tools with cards, undo, confirm (paired with FC7) | the scripted MCP session test passes |
| FP6 — app pages | Envelopes, Tools on `pdf.`, linked from core nav | UI end-to-end for request-signature and merge-with |
| FP7 — parity | every Pagewell suite green against Fruit stage; feature matrix all `verified` or `deferred` | parity report in `IMPLEMENTATION-STATUS.md` with run links |
| FP8 — prod + close | prod deploy, smoke, help pages | prod smoke passes; README `✅ Shipped` |
