# Feature matrix — Pagewell → Fruit

Starts as Pagewell's `feature-matrix.md` at `d0dcc906`. The **Pagewell status** column is frozen; **Fruit status** is live and moves to `verified` (with the run) or `deferred` (with Pagewell's reason) by FP7. **Repo** says who owns the row after the split.

| Feature | Pagewell status (frozen) | Repo | Fruit status |
|---|---|---|---|
| Edit a PDF in the browser: open a local file, edit, save to disk, undo tool edits | verified (Chromium, Firefox, WebKit) | pdf | moved (FP2: `apps/pdf-web`, `pdf-web-e2e` in three engines) |
| View, search, organize | verified (Chromium, Firefox, WebKit) | pdf | planned |
| Merge, split | verified on stage (2026-12-02): merge and split run in the deployed runner and make new documents; Split in the editor (PW-71) | pdf | planned |
| Forms fill and author | verified (Chromium, Firefox, WebKit; values survive a save) | pdf | planned |
| Encryption, redaction, sanitize | verified on stage (2026-12-02): server-side redaction removes the term from the saved version (MCP, after a person approves) and sanitize runs as a job; in the editor these are the engine's own tools (PW1) | pdf | planned |
| OCR | verified on stage (2026-12-02): OCR runs in the deployed runner (Latin scripts) | pdf | planned |
| OCR, non-Latin scripts | deferred: engine limit, tracked upstream | pdf | deferred (same reason as Pagewell) |
| Edit existing text | deferred: not built here (design §5) | pdf | deferred (same reason as Pagewell) |
| Office ⇄ PDF | deferred (2026-12-01): needs a quarantined intake and its own LibreOffice container apart from the signing ID; reasons in `GAPS.md` › Office → PDF | pdf | deferred (same reason as Pagewell) |
| Accounts, cloud storage, versions | verified (stage, 2026-11-28) | core | verified on Fruit stage: through the API (fruit-core FC1, `drive-stage` 44) and from the editor (FP2 `cloud-live`, [run](https://github.com/fruitwork/fruit-pdf/actions/runs/47501706824)) |
| Org sharing, links, guests | verified (stage, 2026-11-28) | core | verified on Fruit stage (fruit-core FC1 `sharing-stage` 47; a share link in the real viewer, FP2 `cloud-live`, [run](https://github.com/fruitwork/fruit-pdf/actions/runs/47501706824)) |
| Comments synced across people | verified on stage (Chromium, two browsers; comments on a page, not a selection) | core | verified on Fruit stage (fruit-core FC1 `review-stage` 30; two people in one document, FP2 `cloud-live`, [run](https://github.com/fruitwork/fruit-pdf/actions/runs/47501706824)) |
| Review requests | verified on stage through the API (emails and reminders in tests; asking from the console is later) | core | verified on Fruit stage (fruit-core `review-stage` 30, review requests included; 2026-12-05, fruit-core main 615306f, run from a session against `fruit-core-api-edge-stage`) |
| Request e-signatures | verified on stage (2026-12-02): two signers reach completed and the sealed PDF validates under `pdfsig` | pdf | planned |
| Heavy jobs off-device | verified on stage (2026-12-02): eleven jobs across ten operations succeed in the deployed runner; another org cannot read them | both (core jobs-worker, pdf runner/ops) | planned |
| Remote MCP for agents | verified on stage (2026-12-02) | core | in progress: fruit-core FC5 `mcp-stage` and FC7 `session-stage` verified on stage; the PDF app's tools run in the person's open editor (FP5 `session-live`, on stage after merge); in the cloud after W4 (FP3) |
| Chat with documents, citations | verified on stage | core | verified on Fruit stage (fruit-core `ai-eval` 30/30 = 100% citations, target 90%; paid in credits since FC8; 2026-12-05, fruit-core main 615306f, run from a session against `fruit-core-api-edge-stage`) |
| Edit by chat | verified on stage (2026-12-02) | both (core agent step, pdf engine tools/editor) | planned |
| Shared AI spaces | verified on stage | core | verified on Fruit stage (fruit-core `spaces-stage` 24; 2026-12-05, fruit-core main 615306f, run from a session against `fruit-core-api-edge-stage`) |
| Printing on the web | verified on stage (2026-12-02): the print job's PDF downloads | pdf | planned |
