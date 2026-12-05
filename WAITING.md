# WAITING — what only a person can unblock (fruit-pdf)

Each item: what is blocked, what to do, and how we know it is done. No secrets here. The paired list is fruitwork/fruit-core `WAITING.md`.

| # | Blocks | What to do | Done when |
|---|---|---|---|
| W1 | FP1 merge (the Rust lane resolves `fruit-host` by tag with `--locked`) | push fruit-core's FC2 release tag (the session's proxy refuses tag pushes): `git tag -a contracts-v0.1.0 4e8f6268ce6b88edf33a17c622907e9f50256891 -m "contracts-v0.1.0 (FC2)" && git push origin contracts-v0.1.0` in a fruit-core checkout | the `release-contracts` run on the tag is green and `rust` is green on the FP-3 PR |
| W2 | minting FP-3 in Orunbase (the session's proxy swaps the CLI's login) | from a signed-in shell on a `main` checkout: `orun task create --workspace ws_PZ26XB18 --milestone mls_NJ292JVH --adopt FP-3 --prefix FP --contract tasks/FP-3.TaskContract.yaml` | `task_get FP-3` returns the task |
| W3 | nothing yet (housekeeping) | delete the baseline's platform workers left on Cloudflare after FP1 (`fruit-pdf-{api-edge,admin-worker,…,web-console-next}-{stage,prod}`); orun does not delete a removed component's worker | `wrangler deployments`/the dashboard shows no `fruit-pdf-*` worker besides the app's |
