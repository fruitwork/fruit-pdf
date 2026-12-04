# Re-homed from Pagewell

Every open GAPS and BACKLOG row of Pagewell at `d0dcc906` lands in exactly one of the two Fruit epics. This file holds the ones `fruit-pdf-app` owns and schedules; deferred ones are in `BACKLOG.md`. ⚠ marks a Pagewell row that reads open but later work shipped — verify on import and close it here. Rows owned by both repos are homed by target milestone.

| Source | Row | Summary | Pagewell owner | Fruit milestone |
|---|---|---|---|---|
| GAPS | First-load budget (≤ 8 MB brotli) | 10.67 MB ships, 2.67 MB over budget (PW-C) | pdf | FP2 editor/import |
| GAPS | First page of 100 pages ≤ 2 s | 7.5 s first visit on stage | pdf | FP2 editor/import |
| GAPS | Sync comments from the PDF (`annotationChanged`) | Bridge emits no annotation event; server is truth (D20) | pdf | FP5 live session executor |
| GAPS | Comments anchored to a selection or a point | partial: bridge reports no selection/click | pdf | FP5 live session executor |
| GAPS | Placing fields by drawing on the page | partial: four fixed spots per signer | pdf | FP4 e-sign |
| GAPS | Signing page on its own `sign.` domain | differently: editor origin `/s/<token>` (D26) | pdf | FP4 e-sign (after FC6) |
| BACKLOG | Editor#1 | First-load size: 10.3 MB brotli; needs lean engine build or on-demand parts | pdf | FP2 editor/import |
| BACKLOG | Editor#2 | Thumbnails for docs never saved from editor (render page 1 in upload text job) | both | FP3 jobs+tools |
| BACKLOG | Editor#3 | Comments and signature fields placed by clicking (upstream click-to-place hook) | pdf | FP5 live session executor |
| BACKLOG | Platform#3 | WebKit-only flake: ~1 in 4 runs a page stalls at engine start, passes on retry | pdf | FP7 parity |
