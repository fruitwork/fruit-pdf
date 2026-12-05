# pdf-web

Fruit PDF's editor on the web (`fruit-pdf-web-<env>`, from Pagewell's editor-web). A small Worker
(`src/worker.ts`) in front of Workers Static Assets serves:

| Route | What |
|---|---|
| `/edit/local` | The editor; open a PDF from this device, edit it, save it back to disk |
| `/edit/<doc_…>?org=<org_…>` | A Fruit.work drive document, opened through fruit-core's API with the editor token core's console hands over; each save is the document's next version. `/edit/fixture` is a generated 100-page PDF |
| `/l/<token>`, `/space/<token>`, `/s/<token>` | A share link (view only), a space visitor's page, a signer's page (signing returns with FP4) |
| `/pkg/<sourceHash>/…` | The editor bundle: `crates/fruit-pdf-bridge` compiled to wasm. The wasm is stored brotli-compressed and served with `Content-Encoding: br` |
| `/health` | `{"ok":true}` |

## The editor bundle

Compiling the editor takes the better part of an hour, so deploys never do. The Rust lane
(`.github/workflows/rust.yml`, `tooling/editor/artifact.mjs`) builds it on `main` (or on a
dispatch) and publishes `editor-<sourceHash>.tar.gz` on this repository's `editor-artifacts`
release, where `sourceHash` hashes the committed Rust sources. A pin may only name an asset of that
release. `editor-artifact.pin.json` pins one asset by URL and sha256; the build
(`node scripts/editor-artifact.mjs build`) fetches it, verifies it and writes `dist/`. When the
Rust sources move on, the build warns until the pin is updated.

Static Assets take files up to 25 MiB. The raw wasm is larger, so it is shipped as `.wasm.br`
(about 13 MB) and the worker passes the compressed bytes through.

## The tool catalog (FP3)

`/tools.json` is the catalog fruit-core's MCP gateway reads (the manifest's `tools.catalog`, FC5):
`{catalogVersion: 1, app: "pdf", tools: [{name, readOnly, description, inputSchema}]}`. The build
writes it from `containers/pdf-runner/engine-tools.json`, the allowlist the runner enforces
(`scripts/tool-catalog.mjs` refuses a malformed one), so the two cannot disagree. A change to the
allowlist alone does not redeploy pdf-web; the next pdf-web deploy serves it. The manifest names
the catalog once the runner is deployed (WAITING W4): a catalog with the cloud executor needs
`bindings.runner`.

## The page API

`window.fruitPdf` exposes `editor` (`FruitPdfEditor`: `open`, `save`, `isDirty`, `automation`,
`undo`, `canUndo`) and the page's own `open`, `save` and `automation`, for tests.

## Pairing with fruit-core

The worker writes fruit-core's API origin (`fruit-core-api-edge-<env>`) and its console origins
(`fruit-core-web-console-next-<env>` and `<env>.fruit.work`) into the page. The page says
`fruit-core:hello` to the window that opened it, on those origins only, and accepts a
`fruit-core:session` reply from that window for this org and this API: an editor token for this
one document, kept in `sessionStorage`, never in a URL. core's edge allows this origin (CORS) and
accepts the editor token only on the editor's routes for that document.

## Review (PW5)

For a drive document the editor shows a side panel (`public/review.js`): the document's comment
threads, a form to comment on a page, replies, resolve and reopen, who else is here, and the edit
lease. It joins the document's room in review-worker over a WebSocket with a single-use ticket
(`POST …/room/ticket`), reconnecting when it drops. The first person who may edit holds the lease;
Save is off for the others until it is free. Comments are always rendered as text.

## Signing page (PW6)

`/s/<token>` is the signer's page (`public/signing.js`): no account, the link token is the key,
checked by fruit-pdf's app worker (FP4; until then the page says it cannot reach signing). The signer asks for an emailed code and enters it, then reads each
document exactly as sent (the editor, view only), fills their fields in the side panel (a typed
or drawn signature or initials, text, checkboxes; the date is set by the server), ticks the
consent box and signs, or declines with a reason. It works at phone width (the panel goes under
the document). Everything shown is rendered as text.
