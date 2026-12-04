# fruit-pdf-app — design

Fruit PDF is the PDF app of Fruit.work. It is derived from Pagewell at `d0dcc906862d56b7b2b0ce269b1d725ecd00ab2e` and keeps every PDF behaviour Pagewell has (Appendix A of the brief; Pagewell's `inherited/design.md` with its D-numbered departures applied). It owns **no** identity, org, billing, drive, comments, AI or MCP: those are `fruit-core`'s, reached through service bindings and `@fruit/app-sdk`. Where this design and Pagewell's as-built record differ, the as-built behaviour wins and is noted.

## 1. The resource model

### 1.1 The app's own D1 (`packages/pdf-db`)

The cirrus-baseline bootstrap's D1 database becomes this app's database. It holds only PDF-specific data, every row keyed by core's `org_id` (and `doc_id` where it refers to a drive document). Moved from Pagewell's migrations, numbers kept for traceability:

| Migration | Tables | Id prefixes |
|---|---|---|
| `250_sign_core` | envelopes, envelope documents (several per envelope, PW-87), signers (sequential/parallel), fields (page + one of four spots, D26), evidence (hash-chained, append-only via triggers) | `env_`, `sgn_`, `fld_`, `evd_` |
| `251_sign_sender` | sender identity on envelopes | — |
| `301_sign_otp_limits` | signer OTP attempt limits | — |

No user, org, member, file or version table exists here. A signer is an email plus a verified code, not a core user. The envelope admin listing (PW-82) and the evidence chain hold across the split: documents are read by id through core's files API; hashes "as sent" (D24) are computed on the bytes core returns.

### 1.2 Drive documents

Documents and versions live in core's drive (R2 `org/<orgId>/doc/<docId>/v/<n>.pdf`). The app reads and writes them only through core's files API (`@fruit/app-sdk`), with an `fwa_` token (user calls) or a service assertion naming the org (jobs and signing completion). Runner inputs and outputs travel through core's jobs-worker (D17), so the container has no network.

## 2. The API, the manifest and the contracts

### 2.1 Workers

| Worker | From Pagewell | Does |
|---|---|---|
| `fruit-pdf-app-worker-{env}` | `sign-worker` + the console's envelope/job routes | the app API behind core's edge (`/v1/apps/pdf/*` → `APP_PDF` binding): envelopes, signers, fields, sending, the public signing API (`sign.` origin), completion (asks core jobs for `sign_complete`), the manifest-registration step on deploy |
| `fruit-pdf-runner-worker-{env}` | the PDF part of `pdf-jobs-worker` (`pdf-runner.ts`, `execute.ts`, image pin, push script) | hosts the `PdfRunner` Container (no internet, `--root` jailed, `sleepAfter`, stage max instances) behind core's `RUNNER_PDF` binding; the op catalog (OCR Latin, compress, merge, split, extract, rotate, flatten, redact apply/by term, sanitize, render, text, print, `sign_complete`, `tool_call` over the 111 allowed engine tools, PW-107) |
| `fruit-pdf-web-{env}` | `editor-web` | the editor page `/edit/:docId` and `/edit/local`, the signing page `/s/:token`, the space-visitor viewer embed, app pages (`/envelopes…`, `/tools`) — static assets with the plain-module shell (D5), the wasm bundle pinned by sha256 and shipped as `.wasm.br` (D6, D7) |

Only the runner worker's deploy holds Containers Edit (`deployTokenEnv`, PW-76; `workers-containers-deploy`, PW-61).

### 2.2 `fruit-app.yaml`

```yaml
id: pdf
name: Fruit PDF                      # PDF_APP_NAME — one constant, also in apps/pdf-web/src/brand.ts
fruit: { icon: assets/icon.svg, color: "#…" }   # not an apple or pear silhouette
fileTypes:
  - { mime: application/pdf, extensions: [pdf], opens: true, preview: thumbnail }
routes:
  editor: https://{pdfHost}/edit/{docId}
  pages:
    - { id: envelopes, label: Envelopes, url: https://{pdfHost}/envelopes }
    - { id: tools, label: PDF tools, url: https://{pdfHost}/tools }
bindings:
  app: fruit-pdf-app-worker-{env}
  runner: fruit-pdf-runner-worker-{env}
tools:
  catalog: tools/pdf-tools.json      # generated from pdfcraft-cli tools at PDFCRAFT_REF + Pagewell's allow-list
  executors: [cloud, session]
prices: { runnerSecond: 1, ocrPage: 2 }
permissions: [files.read, files.write, jobs.run, review.write, ai.ask]
```

CI validates it against the pinned `@fruit/contracts` and registers it on deploy (core's `PUT /v1/admin/apps/pdf/manifest`, callable only by this app's deploy identity).

### 2.3 Contracts consumed

`@fruit/contracts`, `@fruit/sdk`, `@fruit/app-sdk` (`/ui` for the console's components, `/host` for the JS side of the bridge) as release tarballs pinned by URL + integrity in `package.json`, and `fruit-host` as a Cargo git dependency at the same `contracts-v*` tag; all recorded in `fruit-core.pin.json`. A pin bump is its own task. CI runs a contract test against fruit-core **stage**.

### 2.4 The bridge (`crates/fruit-pdf-bridge`)

Implements `fruit_host::Host`: `open_bytes` (upstream patch P1), `save`, `is_dirty`, `automation(call)` (through `pdfcraft_automation::Automation::call`), `events`, `brand(HostBrand)` (patch P2, name = `PDF_APP_NAME`), `navigate`/`find`/`view_state` (Pagewell's `goToPage`/`findText`/`viewState`, PW-114) and `capabilities()` (the tool names the tab can run for the live session).

## 3. Surfaces

- **Editor** (`pdf.fruit.work/edit/:docId`): canvas + comments, activity and assistant panels (comments, presence, lease and Ask are core's, over `DocRoom` and the edge). `/edit/local` opens a disk file with no account. The first page shows from the stored thumbnail while the engine loads (PW-116). Print comes from a server-rendered PDF. Drafts in IndexedDB; save with `baseVersion`, `409 version_conflict` → Save as copy / Reload.
- **Live session** (FP5): the tab registers with `DocRoom`, runs relayed tools through the bridge, shows a tool card with undo, and asks first for destructive steps.
- **Signing page** (`sign.fruit.work/s/:token`): email code verification, fields, completion certificate. Simple electronic signatures only, stated everywhere.
- **App pages** (`pdf.fruit.work/envelopes…`, `/tools`): Pagewell's envelope list/detail/request-signature and "Run a tool" forms, built with `@fruit/app-sdk/ui` so the seam with the console doesn't show; linked from the console nav and the drive's row menu ("Fruit PDF → Merge with…").
- Accessibility: HTML surfaces meet WCAG 2.2 AA; the canvas is an accepted risk (PW-J).

## 4. Events, secrets and integrations

- Audit goes to core's events-worker through the app SDK (`envelope.*`, `signer.*`, `job.*` names unchanged from Pagewell).
- Secrets: a **new** Fruit signing ID (`SIGN_P12_B64`, `SIGN_P12_PASSWORD`, self-signed until a CA certificate is bought) generated per Pagewell's runbook and held as orun secrets — never Pagewell's. Brokered `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_D1_TOKEN` from the `fruitwork` connection; Containers Edit only in the runner's deploy lane.
- Licences: Apache-2.0; PdfCraft notices and `ATTRIBUTION.md` (fonts under SIL OFL) unchanged; no ArtCraft, PdfCraft or Pagewell marks on product surfaces (`tooling/brand-check`).

## 5. Out of scope

Identity, orgs, billing, drive, comments, AI, MCP (fruit-core). Real-time co-editing; editing existing text beyond the engine; non-Latin OCR; qualified signatures, a CA certificate and PAdES B-T timestamps (BACKLOG); Office → PDF (deferred with Pagewell's reason); desktop and mobile apps; a `PDFCRAFT_REF` bump (its own task).

## 6. The alternative rejected

**Keeping the envelope tables in core's D1** (one database, as Pagewell had). Rejected: it would make core carry a PDF app's schema and let the app read core's database, breaking the "apps never read core's DB" rule that keeps a second app honest. The cost is that envelope ↔ document joins become API calls (FC-D), re-verified in FP4.
