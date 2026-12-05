# fruit-pdf-app (FP) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| FP0 — the spec | ✅ done (FP-1 spec, FP-2 listing-ready) | #3, this PR |
| FP1 — app skeleton | ✅ done 2026-12-05 (FP-3): Rust lane and `editor:build` green on main | #5 (eb5a0bb) |
| FP2 — editor + import | in progress (FP-4): part 1, the editor bundle's publishing, in review | FP-4 PR |
| FP3 — jobs + tools through core | | |
| FP4 — e-sign on Fruit | | |
| FP5 — live-session executor | | |
| FP6 — app pages | | |
| FP7 — parity | | |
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

## Inherited departures

See `inherited-departures.md` and `inherited/IMPLEMENTATION-STATUS.md`.
- **`fruit-host` is pinned by commit, not tag.** Cargo.lock pins fruit-core's commit, so FP1 built and merged without the `contracts-v0.1.0` tag; the tags still matter for the npm tarballs (WAITING W1 in fruit-core).

### FP2 — editor and import (FP-4)

- **Two parts.** pdf-web serves a bundle the Rust lane publishes from `main` and pins by sha256, so the publishing lands first (part 1: `tooling/editor/artifact.mjs` `hash`/`pack`, and the `rust` wasm job uploads `editor-<sourceHash>.tar.gz` to this repository's rolling `editor-artifacts` release). Part 2 imports `apps/pdf-web` pinned to that asset, the manifest and its registration.
- **The pack step lives in `tooling/editor`,** beside `build.mjs`, not in the app as Pagewell had it: the Rust lane runs it before any app exists, and pdf-web's build imports `sourceHash` from it.
- **The runner and the sign module follow the move map,** not the plan's FP2 line: `containers/pdf-runner` comes with part 2; `pdf-runner-worker` lands in FP3, behind fruit-core's generic jobs-worker (FC4); the sign module in FP4.
