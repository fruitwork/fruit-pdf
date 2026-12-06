# WAITING — what only a person can unblock (fruit-pdf)

Each item: what is blocked, what to do, and how we know it is done. No secrets here. The paired list is fruitwork/fruit-core `WAITING.md`.

| # | Blocks | What to do | Done when |
|---|---|---|---|
| W1 | ~~FP1 merge~~ not needed: Cargo.lock pins `fruit-host` by commit. The npm tarballs (`@fruit/*`) still need fruit-core's release tags | see fruit-core `WAITING.md` W1 (tags `contracts-v0.1.0` … `-v0.5.0`) | the releases exist; FP2 part 2 installs from them, or from the packed tarballs if they are still missing |
| W2 | ~~minting the epic's Orun tasks~~ done 2026-12-06 | FP-3, FP-4, FP-5, FP-7 and FP-9 minted from this repository's `tasks/` contracts, each in its milestone (FP1, FP2, FP3, FP5, FP7) | done: `orun task list --workspace ws_PZ26XB18` lists them with contracts attached |
| W3 | nothing yet (housekeeping) | delete the baseline's platform workers left on Cloudflare after FP1 (`fruit-pdf-{api-edge,admin-worker,…,web-console-next}-{stage,prod}`); orun does not delete a removed component's worker | `wrangler deployments`/the dashboard shows no `fruit-pdf-*` worker besides the app's |
| W4 | ~~FP3's deploy (`pdf-runner-worker` on stage)~~ done 2026-12-05 | `CLOUDFLARE_CONTAINERS_TOKEN` minted from the workers-containers-deploy template, workspace-shared in `ws_PZ26XB18` | done: `secrets_list` shows it (rotated, 30 days); the stage deploy runs on the next push to `main` |
