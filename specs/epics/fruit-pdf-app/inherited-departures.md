# Inherited departures (Pagewell as-built, kept)

Pagewell's D-numbered departures at `d0dcc906` that concern code this repository now owns. Each stays as built; read the full text in Pagewell's `IMPLEMENTATION-STATUS.md` (fruit-pdf keeps a copy under `specs/epics/fruit-pdf-app/inherited/`) before moving the files it names.

| D | Summary | Area | Owner |
|---|---|---|---|
| D1 | Built in account `openproduct-6ny98czp` (`ws_52SNF622`), not the brief's account/`nexo` connection (risk PW-L) | workspace, Cloudflare connection | both |
| D3 | No product domain; serves on `*.vijayakrishnan12994.workers.dev` | all public origins | both |
| D4 | Brand lives in the bridge, not a `crates/pagewell-brand` crate | `crates/pagewell-web-bridge/src/brand.rs`, `apps/editor-web/public/` | pdf |
| D5 | Editor page is a plain module, not a React shell | `apps/editor-web/public/editor.{html,js,css}` | pdf |
| D6 | Editor bundle prebuilt by Rust lane, pinned by sha256; wasm ships as `.wasm.br` | `apps/editor-web/editor-artifact.pin.json`, `editor-artifacts` release | pdf |
| D7 | wasm built with `profile.web` (opt z, render crates opt 3, fat LTO), no wasm-opt | `Cargo.toml` `profile.web` | pdf |
| D8 | Firefox e2e runs headed under Xvfb on Mesa llvmpipe; no-WebGL2 message | `tests/editor-e2e`, CI workflow | pdf |
| D11 | Drive in console at `/orgs/:orgSlug/drive`; Open hands editor a session via postMessage | `apps/web-console-next` `lib/drive.ts` (`handoffReply`), `apps/editor-web` `/edit/<doc>` | both |
| D17 | PDF runner: pdfcraft-cli + OCR models + Tesseract + qpdf; I/O in body, no network; 12 fixed ops | `containers/pdf-runner`, `.github/workflows/pdf-runner.yml` | pdf |
| D18 | Jobs act through the drive as the person; `JobRunner` Durable Object instead of a Queue | `apps/pdf-jobs-worker`, migration `220_jobs_core` | both |
| D19 | Console "Run a tool…" with jobs tray; editor Print via `print` job | `apps/web-console-next` drive row menu, `apps/editor-web` | pdf |
| D22 | Editor review panel: page-level comments (no selection), lease as courtesy, room via ticketed WS | `apps/editor-web` (panel), review-worker API | both |
| D24 | `sign_complete` runner op: fill, flatten, certificate page, PAdES B-B certification; ID from secrets | `containers/pdf-runner`, `SIGN_P12_B64`/`SIGN_P12_PASSWORD` | pdf |
| D25 | sign-worker: sender API, signer `/v1/s/{token}` with email code, completion via pdf-jobs-worker internal route | `apps/sign-worker`, pdf-jobs-worker `/internal/sign-complete`, migration `251_sign_sender` | pdf |
| D26 | Signing page at editor `/s/<token>`; console envelopes; fields at fixed spots, not drawn | `apps/editor-web`, `apps/web-console-next` Envelopes | pdf |
| D27 | Remote MCP: stateless Streamable HTTP, ten tools, `pdf_run`, confirmations as tool result | `apps/mcp-worker` (migration 260) | both |
| D31 | Editor Ask panel; citations render page in panel (canvas doesn't scroll); golden eval | `apps/editor-web`, `tooling/e2e/ai-eval.mjs` | both |
| D32 | Assistant loop runs in editor, model step in ai-worker `/agent`; 12-tool catalog; provenance header | `apps/ai-worker`, `@saas/contracts/agent`, files-worker provenance | both |
| D33 | Editor "Assistant" panel (Ask/Edit tabs), change cards, confirm cards, provenance on save | `apps/editor-web` | pdf |
| D35 | Visitor page at editor `/space/<token>` with bridge `replace()`; console Spaces page | `apps/editor-web`, `crates/pagewell-web-bridge`, console Spaces | both |
