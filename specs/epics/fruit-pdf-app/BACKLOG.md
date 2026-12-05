# fruit-pdf-app — backlog (deferred)

Deferred work carried from Pagewell's GAPS/BACKLOG at `d0dcc906`, with Pagewell's reason, plus Fruit's own deferrals.

| Source | Row | Summary |
|---|---|---|
| GAPS | Canvas accessibility | egui canvas has no DOM for AT; accepted (PW-J) |
| GAPS | Edit existing text, non-Latin OCR | Engine limits; deferred upstream |
| GAPS | Server comments drawn in the PDF view | not done: needs bridge annotation calls + strip on save |
| GAPS | A trusted signing certificate | not done: self-signed Pagewell ID; CA/AATL is a purchase |
| GAPS | Timestamp (PAdES B-T) | not done: needs a timestamp authority |
| GAPS | Office → PDF | deferred: needs quarantined intake + own LibreOffice container |
| BACKLOG | E-sign#1 | Trusted CA/AATL signing certificate and PAdES B-T timestamp |

| Fruit | Choose the PDF app's fruit name | `PDF_APP_NAME` = `Fruit PDF` is a placeholder in one constant and the manifest; renaming is one task. |
| Fruit | PDFCRAFT_REF bump | stays `v0.22.0`; a bump is its own task (P2 no longer applies upstream). |
| Fruit | Drop the baseline's platform tables from the app's D1 | FP1 removed their migrations; the tables (identity, membership, billing, …) still exist, empty, in stage and prod. A `down` migration after FP4, once the app's own tables are in. |
| Fruit | Container scheduling: Durable Object policy | `pdf-runner-worker` uses the default container scheduling wrangler 4 marks deprecated (Pagewell's). Moving to `scheduling_policy: durable_object` changes the `containers` config (`images`, no `instance_type`/`max_instances`) and needs a replacement application; do it once the runner is deployed and measured. |
| Fruit | Version provenance for an agent's changes in the tab | FP5: core's provenance accepts only the assistant's tools (`agent: "assistant"`); an agent's engine tools in the live session are left out of the save's record. Needs a contracts change (an `mcp` agent with its client and engine tool names) in fruit-core, then the editor sends them. |
| Fruit | Live session: comments from a selection, click-to-place | REHOMED to FP5 (annotation sync, selection anchors, click-to-place) but they need an upstream bridge hook (selection/click events); FP5 shipped the relay without them. |
