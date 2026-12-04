# fruit-pdf-app (FP) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| FP0 — the spec | ✅ done (FP-1 spec, FP-2 listing-ready) | #3, this PR |
| FP1 — app skeleton | | |
| FP2 — editor + import | | |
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

## Inherited departures

See `inherited-departures.md` and `inherited/IMPLEMENTATION-STATUS.md`.
