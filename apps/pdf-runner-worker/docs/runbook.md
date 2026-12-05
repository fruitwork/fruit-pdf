# pdf-runner-worker runbook

## The image

`containers/pdf-runner` is built and tested by `.github/workflows/pdf-runner.yml` and published on
the `runner-artifacts` release as `pdf-runner-<sourceHash>.tar.gz`. `runner/runner-image.pin.json`
pins that asset by sha256, and `wrangler.jsonc` names the registry tag
`fruit-pdf-pdf-runner:<sourceHash>` for stage and prod; `node scripts/push-runner-image.mjs check`
(part of the build) fails when they disagree.

To move to a new image: let the pdf-runner workflow publish it on main, then set the pin's url,
sha256 and sourceHash and both `image` tags to it in one PR.

`node scripts/push-runner-image.mjs push` (pre-deploy) puts the pinned image in Cloudflare's
registry: it skips when the tag is already there, otherwise downloads the asset, refuses it unless
its sha256 matches, loads it into Docker and runs `wrangler containers push`.

## Deploying (blocked: WAITING W4)

Deploying a Container needs a token with Containers Edit, and Containers need the Workers Paid
plan. Until the workspace holds `CLOUDFLARE_CONTAINERS_TOKEN` (Orun's workers-containers-deploy
template) for stage and prod, stage and prod only verify. Once it exists, in one PR:

- `component.yaml`: `secretEnv: {CLOUDFLARE_DEPLOY_TOKEN: secret://ws_PZ26XB18/fruit-pdf/{{ .environment }}/CLOUDFLARE_CONTAINERS_TOKEN}`,
  `parameters.deployTokenEnv: CLOUDFLARE_DEPLOY_TOKEN`, and the `github-push-main` deploy rule on
  stage (prod after stage is proven);
- fruit-core: bind `RUNNER_PDF` → `fruit-pdf-runner-worker-stage` on jobs-worker stage, and add
  `bindings.runner` and `jobs.operations` to `fruit-app.yaml`.

## Failures

- `runner_unavailable` (503): no container binding in this environment, or the container did not
  answer; fruit-core retries it.
- `bad_request` / `unsupported_protocol` / `unknown_app` (4xx): fruit-core sent a request this
  runner does not accept — a protocol mismatch between the two repos; final.
