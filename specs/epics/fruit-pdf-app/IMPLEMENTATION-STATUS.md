# fruit-pdf-app (FP) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| FP0 — the spec | ✅ done (FP-1 spec, FP-2 listing-ready) | #3, this PR |
| FP1 — app skeleton | ✅ done 2026-12-05 (FP-3): Rust lane and `editor:build` green on main | #5 (eb5a0bb) |
| FP2 — editor + import | ✅ done 2026-12-05 (FP-4): on stage the editor opened a drive document through core, saved v2, survived a stale save and restored v1; `pdf` registered and listed `available` ([run](https://github.com/fruitwork/fruit-pdf/actions/runs/47501706824)) | #6, #7, this PR |
| FP3 — jobs + tools through core | in progress (FP-5): #9 the runner image, #10 `pdf-runner-worker`, deployed on stage with the containers token (#__PR__), #11 the tool catalog on pdf-web; #12 the editor on core's app tokens (FC6) | #9–#12, #__PR__ |
| FP4 — e-sign on Fruit | | |
| FP5 — live-session executor | ✅ done 2026-12-05 (FP-7): the editor offers the catalog's tools to the person's agents through core's DocRoom relay (fruitwork/fruit-core#16, #17); reads run at once, changes are cards with Undo, removals ask first; `app-register` with `session-live` green on main (b34bce1); two `cloud.spec` races fixed in the follow-up | #13, #14 |
| FP6 — app pages | | |
| FP7 — parity | in progress (FP-9): the core half is at parity on Fruit stage — drive 44/44, sharing 47/47, review 30/30, mcp 62 (Pagewell 51, more tools), mcp-conformance 6/6, ai-eval 30/30, spaces 24, load 10/10, prod-smoke 13/13 on prod and stage ([apps-stage](https://github.com/fruitwork/fruit-core/actions/runs/47519436933)); sign 43, mcp-jobs 24 and jobs 22 wait for FP3/FP4 (WAITING W4) | this PR |
| FP8 — prod + close | | |

## Parity report

(FP7: each Pagewell suite, its Pagewell count, its Fruit stage count and run link.)

## Departures from the design

### Bootstrap

No Workers-and-D1-only baseline is supported by the software-factory skill (cirrus or lumen only); fruit-pdf is bootstrapped from `cirrus-baseline` `baseline-v29` and its platform workers are removed in FP1.

### FP1 — app skeleton

- **The platform is gone, its wiring stays.** Every cirrus-baseline worker, the console, their tests and the platform packages (`cli`, `contracts`, `sdk`, `notifications-client`, `policy-engine`, `shared`, `testing`, `webhook-verifier`) are removed. `packages/db` became `packages/pdf-db` (`@fruit-pdf/db`): the D1 executor, the migration runner and `000_control` only; the signing migrations arrive in FP4. Its executor and runner tests stay, as `tests/pdf-db` (58). `cloudflare-d1`, `cloudflare-kv`, `db-migrate` (now `buildFilter: @fruit-pdf/db`) and CI's lanes are unchanged.
- **The console's custom-domain component is removed** (`infra/terraform/cloudflare-domain`): it was unsubscribed and attached only `web-console-next`. The app's hostnames come with its workers (FP2, FP4).
- **`apps/` is empty until FP2.** `intent.yaml` discovers `infra/`, `packages/` and `tests/`; the `preview` block (the console) and the stage/prod console links are gone.
- **The workers the baseline deployed stay on Cloudflare** (stage and prod, `fruit-pdf-*`): orun does not delete a worker whose component is removed. They serve nothing the app uses; removing them is WAITING W3. The baseline's platform tables stay in the app's D1 (the runner ignores applied rows the manifest no longer lists); BACKLOG.
- **Rust lane.** `rust.yml` runs fmt, clippy and test on the workspace, and `editor:build` (`tooling/editor/build.mjs`): the bridge for wasm32, wasm-bindgen, a raw/gzip/brotli report and a budget of 10,666,672 B brotli (Pagewell's measured first load, FP-G; any growth fails). Measured on this branch: `fruit_pdf_bridge_bg.wasm` 44,090,071 B raw, 10,664,052 B brotli, 2,620 B inside the budget. Publishing the bundle (Pagewell's `editor-artifacts` release) and `editor-e2e.yml` come with `apps/pdf-web` in FP2, `pdf-runner.yml` with the runner worker in FP3; their move-map rows stay `planned`.
- **`fruit-host`.** `crates/fruit-pdf-bridge` depends on `fruit-host` from fruitwork/fruit-core by the tag `contracts-v0.1.0` (git dependency; `--locked`). `PdfHost` implements `HostBridge`: `open_bytes` checks for a PDF and resets the undo history, `automation` runs PdfCraft's tools through the executor (P1 `open_bytes`), and an edit marks the document dirty and raises `Dirty(true)`. `save` returns the bytes and clears it, and `brand` installs `Fruit PDF` (P2). Find, navigation and view state need the mounted editor and are declared unsupported until FP2.
- **The move map** was regenerated with fruit-core's current rules (FC1 moved 11 rows: sign facade, e-signature docs, sign contracts) and the statuses of both repos' copies: FP1's 2031 rows are `moved`.
- **`fruit-host` is pinned by commit, not tag.** Cargo.lock pins fruit-core's commit, so FP1 built and merged without the `contracts-v0.1.0` tag; the tags still matter for the npm tarballs (WAITING W1 in fruit-core).

### FP2 — editor and import (FP-4)

- **Two parts.** pdf-web serves a bundle the Rust lane publishes from `main` and pins by sha256, so the publishing lands first (part 1: `tooling/editor/artifact.mjs` `hash`/`pack`, and the `rust` wasm job uploads `editor-<sourceHash>.tar.gz` to this repository's rolling `editor-artifacts` release). Part 2 imports `apps/pdf-web` pinned to that asset, the manifest and its registration.
- **The pack step lives in `tooling/editor`,** beside `build.mjs`, not in the app as Pagewell had it: the Rust lane runs it before any app exists, and pdf-web's build imports `sourceHash` from it.
- **The runner and the sign module follow the move map,** not the plan's FP2 line: `containers/pdf-runner` moves to FP3 with `pdf-runner-worker` (and Pagewell's `pdf-runner.yml`), behind fruit-core's generic jobs-worker (FC4); the sign module in FP4. The editor's signing page and request-signature dialog are imported but answer that signing is unavailable until FP4.
- **pdf-web pairs with fruit-core by host name.** The worker derives core's API (`fruit-core-api-edge-<env>`) and console origins (`fruit-core-web-console-next-<env>` and `<env>.fruit.work`) from its own `fruit-pdf-web-<env>` name; the page accepts the hand-off from any of those origins (Pagewell had one). Messages, headers and storage keys use core's names (`fruit-core:hello`/`fruit-core:session`, `x-fruit-core-*`) and the page API is `window.fruitPdf`.
- **A pin may only name this repository's release** (`checkPin`, tested): the first part-2 pin is the bundle part 1 published from `main`.
- **The manifest declares no binding yet.** Core marks an app unavailable when a declared worker is not bound, so `bindings.app`, `bindings.runner`, `jobs` and `tools` join with their workers (FP3, FP4); `routes.pages` with the app pages (FP6). Local validation is a shape check until `@fruit/contracts` is released (fruit-core W1); core validates in full on registration.
- **Registration and the stage editor proof run in `app-register.yml`,** after CI on `main`: register on stage, check `GET /v1/apps` lists `pdf` as available, then `cloud-live.spec.mjs` (chromium) opens a drive document on stage through the console hand-off, saves version 2 and survives a stale save.
- **Open with from core's drive does not hand over a session yet** (FC3 opens the app's editor without one); core's Open does, to this same origin. fruit-core FC6 (`fwa_` sessions) replaces both. *FC6 (fruitwork/fruit-core#15): both now hand the tab an app token scoped to `pdf`.*
- **The live signing spec waits for FP4** (`LIVE_SIGN=1` runs it): core answers 404 for envelopes until fruit-pdf's app worker serves them. The first stage run passed the other three live specs (drive, share link, two people in one document).

### FP5 — live-session executor (FP-7)

- **The tab registers the whole catalog.** On every (re)connection to the document's room, `public/session.js` sends `session.register {app: "pdf", tools}` with the 111 names of `/tools.json` (the same catalog core's gateway lists); the engine in the tab is the runner's, so every catalog tool runs in both. It rides on the review socket (review.js gains `send`, `onOpen`, `onEvent`), so there is one room connection per tab.
- **The manifest declares the catalog with the session executor now, not after W4.** FP3 planned `tools` together with the runner (the cloud executor needs `bindings.runner`); with FC7 a session-only catalog is valid, so `fruit-app.yaml` names `/tools.json` with `executors: [session]` and `tooling/app/register.mjs` uploads the catalog after the manifest (`PUT /v1/admin/apps/pdf/catalog`). The cloud executor joins after W4. Until then an agent's call on a document nobody has open answers `session_required`.
- **Reads run at once; changes are the open document's, as cards.** A writing tool's change shows in the assistant's Edit tab as an "Agent:" card with Undo and joins the assistant's history (`via: "agent"`), so Undo — the card's, an earlier card's replay (PW-98) or the editor's button — works across both. Nothing is saved until the person saves; the agent's result says `saved: false`. The panel opens on the Edit tab when a call arrives.
- **Removals ask first.** Tools that delete, remove, flatten, reset or rewrite the file (`page_delete`, `content_delete`, `doc_remove_hidden`, `doc_flatten`, `form_reset`, `pdfa_convert`, `xfa_to_static`, …: `needsConfirm`) show a confirm card. No, or no answer within the relay's wait (core sends `timeoutMs`: 60 s for writing tools, fruitwork/fruit-core#16), is `declined` for the agent.
- **What the tab refuses.** A writing tool while someone else holds the lease or the person can only comment (`read_only`), while the assistant is changing the document (`busy`), a name not in the catalog (`unknown_tool`), and engine failures (`tool_failed`, with the engine's message). Another app's call is not answered (the relay times out). Results over 200 000 JSON characters come back cut (`truncated: true`; core's limit is 256 KiB).
- **No provenance for an agent's changes yet.** Core's version provenance names the assistant's tools only (`agent: "assistant"`, its catalog's edit tools); an engine tool would make the save invalid. A save after only agent changes carries no header; a mixed one records the assistant's tools only (BACKLOG).
- **The first `pdf-web-e2e` run on main failed** at `cloud.spec`'s @-mention test (stage job only): the editor takes focus when it has loaded, and on the slower stage runner it loaded after the test began typing, hiding the list. The test now waits for the live session, which starts after the editor; the token-renewal test no longer fails when a request already in flight lands with the old token.
- **Tests.** `scripts/session.test.mjs` (which tools ask, results, every refusal), `cloud.spec` "live session (FP5)" against a faked room (reads, `read_only` under someone else's lease, a change with Undo, a delete declined then done, another app's call ignored), and `session-live.spec` on stage with a real MCP client (OAuth), run by `app-register.yml` after each deploy.

### FP3 — jobs and tools through core (FP-5)

- **Two parts again.** The runner worker pins an image the `pdf-runner` workflow publishes from `main` (`runner-artifacts` release), so the image lands first (part 1: `containers/pdf-runner`, `tooling/engine-tools`, `pdf-runner.yml`); part 2 brings `apps/pdf-runner-worker`, the manifest's runner and jobs catalog, and fruit-core binds `RUNNER_PDF`.
- **The container speaks fruit-core's runner protocol.** Its headers are `x-fruit-run`, `x-fruit-outputs` and `x-fruit-pages` (`@fruit/contracts/runner`); the body layout and `{error: {code, message}}` were already the same. The extra request fields core sends (`protocol`, `app`, `instance`, `job`, `org`) are ignored by the container; the runner worker checks them.
- **The engine-tool allowlist has one output.** Pagewell also generated it into `packages/contracts` for its jobs-worker and MCP; in Fruit the list belongs to the app and is published with its tool catalog (part 2).
- **The sealed PDF names Fruit PDF** (`reason: "Completed with Fruit PDF e-sign"`, `contact: "Fruit PDF"`); the signing ID itself is new in FP4.
- **`pdf-runner-worker` is a pass-through, not Pagewell's jobs worker.** Job rows, alarms, retries, reading inputs and saving results are fruit-core's jobs-worker (FC4). This worker checks `x-fruit-run` (protocol 1, app `pdf`, an operation name, `instance: org:<id>`, input sizes adding up to the body) and hands the request to the `PdfRunner` container instance named by `instance` (one per org, as PW-99), returning its answer untouched. It does not depend on `@fruit/app-sdk` (unreleased, fruit-core W1); `src/protocol.ts` mirrors the contract's names.
- **Pagewell's `execute.ts` is core's** (its move-map row is `moved`, absorbed: no file in fruit-pdf). Its only PDF-specific part named new documents (`(merged)`, `(part i of n)`, `(pages …)`); core names them `<first input> (<operation>)`, numbered when several. Accepted: the names are cosmetic and the same for every app.
- **Stage and prod verify only.** Deploying a Container needs a Containers Edit token and Workers Paid; the workspace has only the workers-deploy token (WAITING W4). Until then the worker is dry-run on every PR and `main`, the pin is checked, and the manifest keeps no runner (core would list the app unavailable). The deploy rule, token, image push, `RUNNER_PDF` in fruit-core and the manifest's `bindings.runner`/`jobs` land together after W4.
- **Legacy container scheduling kept.** wrangler 4 warns that the default (non Durable Object) scheduling is deprecated; it is what Pagewell ran in production. Moving to `scheduling_policy: durable_object` changes the config shape and needs a replacement application (BACKLOG).
- **The tool catalog is served by pdf-web** (`/tools.json`, part 3), built from the runner's allowlist (111 tools): `{catalogVersion: 1, app: "pdf", tools: [{name, readOnly, description, inputSchema}]}`. fruit-core has no catalog schema yet; FC5 adopts this shape into `@fruit/contracts`. The manifest names it after W4 (`tools` with the cloud executor needs `bindings.runner`), so FC5 is proven on stage with the sample app's catalog first. *FP5: named now with the session executor.*
- **The editor is on core's app tokens (part 4, after fruitwork/fruit-core#15).** It renews at `/v1/auth/app-tokens/renew` and its print and split jobs name `app: "pdf"`, which core's jobs-worker requires (FC4) and the edge checks against the token's app (FC6). The hand-off message is unchanged. The live specs mint with `POST /v1/auth/app-tokens {appId: "pdf", …}`.
- **The `sign` instance waits for FP4.** Core's protocol names `org:<id>` instances only; Pagewell's platform-wide `sign` instance for `sign_complete` comes back with the sign module.

## Inherited departures

See `inherited-departures.md` and `inherited/IMPLEMENTATION-STATUS.md`.
