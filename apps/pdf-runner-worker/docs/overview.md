# pdf-runner-worker

Fruit PDF's runner (FP3). fruit-core's generic jobs-worker binds it as `RUNNER_PDF`, the name the
app manifest's `bindings.runner` (`fruit-pdf-runner-worker-{env}`) gives, and sends it every job
for the `pdf` app over fruit-core's runner protocol (protocol 1):

- `POST /run` with `x-fruit-run: {protocol, app, operation, options, limits, inputs, instance, job, org}`
  and the inputs back to back in the body.
- The worker checks the header (protocol 1, app `pdf`, an operation name, `instance: org:<id>`, the
  input sizes adding up to the body) and passes the request to the `PdfRunner` container instance
  named by `instance`: one per org, so an org's next job within 30 s finds it warm.
- The container's answer goes back untouched: 200 with `x-fruit-outputs` / `x-fruit-pages` and the
  outputs back to back, or `{error: {code, message}}`. fruit-core retries a 5xx and treats a 4xx
  as final.
- `GET /health` says whether a container binding exists.

The container (`containers/pdf-runner`) has no network: inputs come in the request, outputs go out
in the response. It holds only the app's signing ID (Worker secrets `SIGN_P12_B64` /
`SIGN_P12_PASSWORD`, FP4).

No public route: `workers_dev` is off on stage and prod.
