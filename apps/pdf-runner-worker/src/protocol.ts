// fruit-core's runner protocol (@fruit/contracts/runner, protocol 1), as this worker checks it
// before a request reaches the container. The names mirror the contract one to one; the contract
// is not installed here until fruit-core's contracts release is published (fruit-core WAITING W1).
//
//   POST /run
//     x-fruit-run: {protocol: 1, app: "pdf", operation, options, limits, inputs: [sizes], instance: "org:<id>", job, org}
//     body: the inputs, back to back
//   200 x-fruit-outputs: [{name, type, size}], x-fruit-pages; body: the outputs, back to back
//   4xx/5xx {error: {code, message}}: 5xx or no answer is retried by core, 4xx is final

export const RUNNER_PROTOCOL = 1;
export const RUNNER_HEADERS = { run: "x-fruit-run", outputs: "x-fruit-outputs", pages: "x-fruit-pages" } as const;
export const APP_ID = "pdf";

/** One container instance per org (PW-99): `org:<public org id>`. */
const INSTANCE = /^org:[A-Za-z0-9_-]{1,80}$/;

export interface RunRequest {
  protocol: number;
  app: string;
  operation: string;
  inputs: number[];
  instance: string;
}

export type Checked = { ok: true; run: RunRequest } | { ok: false; status: number; code: string; message: string };

/** Whether the x-fruit-run header is a protocol-1 request for this app that names an org's instance. */
export function checkRun(header: string | null): Checked {
  let run: Partial<RunRequest> | null;
  try {
    run = JSON.parse(header ?? "") as Partial<RunRequest>;
  } catch {
    return { ok: false, status: 400, code: "bad_request", message: `${RUNNER_HEADERS.run} must be JSON` };
  }
  if (!run || typeof run !== "object") return { ok: false, status: 400, code: "bad_request", message: `${RUNNER_HEADERS.run} must be an object` };
  if (run.protocol !== RUNNER_PROTOCOL) return { ok: false, status: 400, code: "unsupported_protocol", message: `protocol must be ${RUNNER_PROTOCOL}` };
  if (run.app !== APP_ID) return { ok: false, status: 404, code: "unknown_app", message: `this runner serves the ${APP_ID} app` };
  if (typeof run.operation !== "string" || !/^[a-z][a-z0-9_]{0,39}$/.test(run.operation)) return { ok: false, status: 400, code: "bad_request", message: "operation is required" };
  if (typeof run.instance !== "string" || !INSTANCE.test(run.instance)) return { ok: false, status: 400, code: "bad_request", message: "instance must be org:<id>" };
  if (!Array.isArray(run.inputs) || run.inputs.length < 1 || !run.inputs.every((n) => Number.isInteger(n) && n > 0)) return { ok: false, status: 400, code: "bad_request", message: "inputs: the byte size of each input" };
  return { ok: true, run: run as RunRequest };
}

export const failure = (status: number, code: string, message: string) =>
  new Response(JSON.stringify({ error: { code, message } }), { status, headers: { "content-type": "application/json" } });
