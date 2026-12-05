// pdf-runner-worker (FP3): Fruit PDF's runner, bound by fruit-core's jobs-worker as RUNNER_PDF.
// It answers fruit-core's runner protocol (src/protocol.ts) by passing each checked request to the
// pdf-runner container instance the request names (one per org), and the container's answer
// straight back. No public route (workers_dev off): only service bindings reach it.
import { checkRun, failure, RUNNER_HEADERS } from "./protocol.js";
import type { PdfRunner } from "./pdf-runner.js";

export { PdfRunner } from "./pdf-runner.js";

export interface Env {
  PDF_RUNNER?: DurableObjectNamespace<PdfRunner>;
  /** Local and test runs: a pdf-runner container listening over HTTP instead of the Containers binding. */
  RUNNER_URL?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json({ ok: true, service: "pdf-runner-worker", container: Boolean(env.PDF_RUNNER || env.RUNNER_URL) });
    }
    if (url.pathname !== "/run") return failure(404, "not_found", "Not found");
    if (request.method !== "POST") return failure(405, "method_not_allowed", "POST /run");

    const checked = checkRun(request.headers.get(RUNNER_HEADERS.run));
    if (!checked.ok) return failure(checked.status, checked.code, checked.message);

    // The inputs are buffered (core bounds their size) so the container gets a body of known length.
    const body = await request.arrayBuffer();
    const total = checked.run.inputs.reduce((n, size) => n + size, 0);
    if (body.byteLength !== total) return failure(400, "bad_request", "the body is not the inputs the header lists");
    const headers = new Headers({ [RUNNER_HEADERS.run]: request.headers.get(RUNNER_HEADERS.run)!, "content-length": String(total) });
    const init: RequestInit = { method: "POST", headers, body };
    try {
      if (env.PDF_RUNNER) {
        const stub = env.PDF_RUNNER.get(env.PDF_RUNNER.idFromName(checked.run.instance));
        return await stub.fetch(new Request("http://pdf-runner/run", init));
      }
      if (env.RUNNER_URL && /^https?:\/\/\S+$/.test(env.RUNNER_URL)) {
        return await fetch(`${env.RUNNER_URL.replace(/\/$/, "")}/run`, init);
      }
    } catch {
      // No answer: core retries a 5xx.
      return failure(503, "runner_unavailable", "The PDF runner could not be reached");
    }
    return failure(503, "runner_unavailable", "This environment has no PDF runner");
  },
} satisfies ExportedHandler<Env>;
