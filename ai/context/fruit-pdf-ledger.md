# fruit-pdf ledger

Read first on every resume, then `fruit-factory-notes.md` and `WAITING.md` (beside the checkouts, outside the repo), `orun task epic show fruit-pdf-app`, `specs/epics/fruit-pdf-app/IMPLEMENTATION-STATUS.md`, `MOVE-MAP.md`, and `gh pr list --state all`. The paired platform ledger is fruitwork/fruit-core `ai/context/fruit-core-ledger.md`.

## Status (2026-12-05)

FP0 ✅ (#3, #4). FP1 ✅ (#5, FP-3): pdfcraft v0.22.0 vendored with P1/P2, the Rust workspace and `crates/fruit-pdf-bridge` implementing `fruit-host` (pinned by commit), the platform removed. FP2 ✅ (FP-4: #6 bundle publishing, #7 `apps/pdf-web`, `fruit-app.yaml`, registration on stage; the stage editor opened, edited and saved a drive document through core). FP3 in progress (FP-5): #9 publishes the runner image; #10 `pdf-runner-worker` behind core's jobs-worker, verify only until the Containers token (W4); #11 serves the tool catalog at pdf-web `/tools.json`; part 4 moves the editor onto core's `fwa_` app tokens (fruit-core FC6, #15). fruit-core: FC1–FC4 merged (FC4 generic jobs-worker, fruitwork/fruit-core#12); release tags pending (fruit-core W1).

### 2026-12-04

Phase A done: workspace `fruit-pdf` = `ws_PZ26XB18` under `openproduct-k3vfwcch`; cirrus-baseline v29 bootstrapped in one run (PR #1, #2); stage and prod healthy (its platform workers are removed in FP1). Epic EP-2 minted with FP0–FP8; FP-1 (this PR) and FP-2 open. fruit-core FC0 ✅ (fruitwork/fruit-core #3, #4).

## Inputs actually used

| Input | Value |
|---|---|
| Account | `openproduct-k3vfwcch` / `ws_K3VFWCCH` |
| Workspace | `Fruit PDF` / `fruit-pdf` = `ws_PZ26XB18` (`org_0d1421c295a54a43af7d8febe8f173bf`) |
| Paired workspace | `Fruit Core` / `fruit-core` = `ws_M2C17MFJ` |
| Cloudflare connection | `fruitwork` = `int_2ea7aaffee4f43588426e5b3a75ce2ad` (account-shared) |
| GitHub connection | `fruitwork` = `int_b5198f3b8bb44a59b350fa4457bf8ea3` (Orunbase App on org `fruitwork`, all repos; replaced the user-level `fruitadmin` install for repo work) |
| workers.dev subdomain | `fruitwork` |
| Repo | `fruitwork/fruit-pdf` (public) |
| Domain | `fruit.work` zone on the fruitwork Cloudflare account; Email Sending on `mail.fruit.work` |
| Baseline | `cirrus-baseline` `baseline-v29` (v28 requested; the registry resolves it to v29) |
| `PAGEWELL_REF` | `d0dcc906862d56b7b2b0ce269b1d725ecd00ab2e` |
| `PDFCRAFT_REF` | `v0.22.0` = `ac140f809d554981a5276d748e6193fcf4d4bdfa` (re-added as a subtree in FP1) |
| Contracts | `fruit-host` pinned to fruit-core tag `contracts-v0.1.0` (Cargo git dependency, FP1); the npm tarballs are pinned when the first app worker lands (FP2) |
| Epic | `fruit-pdf-app` = EP-2 (`epc_M8VHPWN3`), cluster FP |

## Milestones (Orunbase ids)

FP0 `mls_MRMBSSY8` · FP1 `mls_NJ292JVH` · FP2 `mls_WS2NKJXQ` · FP3 `mls_RHSDR5HX` · FP4 `mls_AE3KZWQG` · FP5 `mls_00KRJCRY` · FP6 `mls_A1ZTDHT1` · FP7 `mls_KP94PFG4` · FP8 `mls_N3ER08GW`

## Tasks

| Key | Milestone | PR | Rung |
|---|---|---|---|
| FP-1 | FP0 | #3 (bcbb206) | done on merge |
| FP-2 | FP0 | #4 | done on merge |
| FP-3 | FP1 | #5 (eb5a0bb) | done; task not minted (W2) |
| FP-4 | FP2 | #6, #7, #8 | done; task not minted (W2) |
| FP-5 | FP3 | #9, #10, #11, #12 | in progress; deploy waits on W4; task not minted (W2) |
| FP-7 | FP5 | #13 (live session), #14 (e2e races) | ✅ done; task not minted (W2) |
| FP-9 | FP7 | this PR (core half of parity on stage) | in progress; sign, mcp-jobs and jobs wait on W4; task not minted (W2) |

## Skill revisions run under (orun skills list, 2026-12-04)

| Skill | rev |
|---|---|
| orunbase | `sha256:fe17c72a27677ad7935fb59f4e74076038d5bf6f95639eebcbaf175087f32404` |
| software-factory | `sha256:ac5be0858451337cddf64fe65be336be119dd17a5d11aff776c918b73af1dc35` |
| orun-cli | `sha256:8c475ab27e312b0f7bf78453bab1ee64d9c8f77d033a3c9986a654b85ec229d9` |
| planning | `sha256:6caf76f6fc7099f355761e45d23afcaf59ccc7b8458af81def0b4d95f49c0f63` |
| design-authoring | `sha256:e6ed5ba1b93ec7d9f2900fcae69b7e7b54db92094f4f1a60f746f38c1c3ed975` |
| initiative-lifecycle | `sha256:9ed675c8927140e4aee5f64cc21521cf1889af9d45b86b89dee68d92b3a13085` |
| milestone-loop | `sha256:8a814c285a9f30d0a4d2c91521ac513aed0f532ff18bdc3fb4e30ccf840c2293` |
| task-branch-pr | `sha256:83c7d906a21d7919290364e9e5fa429b84947cab4f70c7083f456c80f1f6ebfd` |
| pr-provenance | `sha256:ea0af746b15ef259878c1573ea57faf427f160a43f7cfcbf94516a434f682b43` |
| mcp-tools | `sha256:d070d616a00b1fe03e17062e1daf4c95d05509090b2b563f9a511f268938e73a` |

## Decisions

- 2026-12-04: milestone tables pre-approved by the user in the prompt.
- 2026-12-04: build on cirrus-baseline v29 (registry moved past v28) — FC-J.
- 2026-12-04: no data migration from Pagewell (fruit-core FC-K); Pagewell keeps running untouched.
- 2026-12-04: bootstrapped from cirrus-baseline (the skill supports only cirrus/lumen); its platform workers are removed in FP1, its D1 becomes the app database.
- 2026-12-04: `PDF_APP_NAME` = `Fruit PDF` (placeholder, one constant).
- 2026-12-04: Orunbase writes go through the orun CLI as `admin@fruit.work`; the session's remote MCP connector is another identity (FC-I).

## Build notes

- The bootstrap needs an orun newer than the latest release (v2.96.0): baseline v29's `orun.integrations/reconcile` hook passes a `secrets` list that exists only on sourceplane/orun `main`. Built from main (12d3a55) with `ORUN_BACKEND_URL=https://api.orunbase.com` (source builds default to the oruncloud workers.dev backend).
- The GitHub org runs ~5 Actions jobs at once: the first convergence deadlocked (prod lanes polling for prod wiring held every slot while the prod D1 job waited). Fix: cancel, re-run the D1 job alone, then `gh run rerun --failed`.

## Live URLs

- api-edge: https://fruit-pdf-api-edge-stage.fruitwork.workers.dev/health · https://fruit-pdf-api-edge-prod.fruitwork.workers.dev/health
- console: https://fruit-pdf-web-console-next-stage.fruitwork.workers.dev · https://fruit-pdf-web-console-next-prod.fruitwork.workers.dev
- repo: https://github.com/fruitwork/fruit-pdf

## Measured budgets

(none yet; Pagewell's are the baseline — see the epic's inherited notes)

## Open risks

See `specs/epics/fruit-pdf-app/risks-and-open-questions.md` (FP-A…FP-G, carried PW-A/B/C/E/H/J/M).
