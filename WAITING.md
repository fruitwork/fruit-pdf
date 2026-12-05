# WAITING — what only a person can unblock (fruit-pdf)

Each item: what is blocked, what to do, and how we know it is done. No secrets here. The paired list is fruitwork/fruit-core `WAITING.md`.

| # | Blocks | What to do | Done when |
|---|---|---|---|
| W1 | ~~FP1 merge~~ not needed: Cargo.lock pins `fruit-host` by commit. The npm tarballs (`@fruit/*`) still need fruit-core's release tags | see fruit-core `WAITING.md` W1 (tags `contracts-v0.1.0`, `-v0.2.0`, `-v0.3.0`) | the releases exist; FP2 part 2 installs from them, or from the packed tarballs if they are still missing |
| W2 | minting FP-3 in Orunbase (the session's proxy swaps the CLI's login) | from a signed-in shell on a `main` checkout: `orun task create --workspace ws_PZ26XB18 --milestone mls_NJ292JVH --adopt FP-3 --prefix FP --contract tasks/FP-3.TaskContract.yaml`; FP-4: `--milestone mls_WS2NKJXQ --adopt FP-4 … tasks/FP-4.TaskContract.yaml`; FP-5: `--milestone mls_RHSDR5HX --adopt FP-5 … tasks/FP-5.TaskContract.yaml` | `task_get FP-3` … `FP-5` return the tasks |
| W3 | nothing yet (housekeeping) | delete the baseline's platform workers left on Cloudflare after FP1 (`fruit-pdf-{api-edge,admin-worker,…,web-console-next}-{stage,prod}`); orun does not delete a removed component's worker | `wrangler deployments`/the dashboard shows no `fruit-pdf-*` worker besides the app's |
| W4 | FP3's deploy and done-when (`pdf-runner-worker` on stage, then `jobs-stage`, `runner-cold-stage`), and everything after that runs jobs | in Orun workspace `ws_PZ26XB18`, create the brokered secret `CLOUDFLARE_CONTAINERS_TOKEN` for `fruit-pdf/stage` and `fruit-pdf/prod` from the workers-containers-deploy template (Workers Scripts Edit + Containers Edit); confirm the Cloudflare account is on Workers Paid (Containers need it) | `secrets_list` shows `CLOUDFLARE_CONTAINERS_TOKEN` in both environments; a deploy of `pdf-runner-worker` to stage pushes the image and succeeds |
