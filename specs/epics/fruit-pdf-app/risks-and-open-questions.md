# fruit-pdf-app — risks and open questions

Each entry is a letter, a title, and a state: **RISK**, **RESOLVED**, **ACCEPTED**, **SETTLED**. Pagewell's open risks that concern the app are carried at the end; platform risks (contracts, bindings, live session, credits) are in fruit-core's FC-A…FC-K.

## FP-A — Upstream PdfCraft churn (RISK, mitigated)

P2 (brand) no longer applies to upstream `main` (`craft::ui` move). `PDFCRAFT_REF` stays `v0.22.0`; a bump is its own task with the patch table, budgets and every suite re-run.

## FP-B — Containers on a new account (RISK, mitigated)

The `fruitwork` Cloudflare account must be on Workers Paid with Containers; Containers Edit only for the runner's deploy (`deployTokenEnv`); cold starts measured on stage in FP3 against PW-75/PW-99's numbers.

## FP-C — The split D1 (RISK, mitigated)

Envelope ↔ document joins become API calls to core. The envelope admin listing (PW-82) and the evidence chain are re-verified in FP4 (fruit-core FC-D).

## FP-D — The PDF app's name is a placeholder (ACCEPTED)

`Fruit PDF` lives in one constant (`PDF_APP_NAME`) and the manifest; renaming is one task.

## FP-E — Brand (RISK, mitigated)

No ArtCraft, PdfCraft or Pagewell marks on Fruit surfaces; P2's host brand sets `PDF_APP_NAME`; the fruit icon is not an apple or pear silhouette.

## FP-F — Local toolchain (RISK, open)

The factory machine's cargo is broken (Homebrew libgit2/llhttp mismatch), and wasm-bindgen and docker are missing. CI builds Rust and the container; local gates need W2 fixed first.

## FP-G — Editor budgets (ACCEPTED, carried)

Pagewell missed its first-load (10.67 MB brotli against ≤ 8 MB) and first-page (7.5 s cold against ≤ 2 s) budgets (PW-C). Pagewell's measured values are the regression baseline; any growth fails.

## Carried from Pagewell
- **PW-A — Engine maturity** (RISK, mitigated). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
- **PW-B — Embedding the web build** (RISK, mitigated). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
- **PW-C — Wasm size and memory** (RISK, open: both PW1 budgets are missed). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
- **PW-E — Container limits and cost** (RISK, mitigated). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
- **PW-H — E-signature expectations** (ACCEPTED). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
- **PW-J — Accessibility of the canvas** (ACCEPTED). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
- **PW-M — Build tooling on the build machine** (RISK, open). Carried from Pagewell; text in `inherited/risks-and-open-questions.md`.
