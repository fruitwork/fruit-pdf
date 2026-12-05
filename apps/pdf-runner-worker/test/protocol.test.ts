// The request checks pdf-runner-worker makes before the container sees a job (node --experimental-strip-types).
import assert from "node:assert/strict";
import test from "node:test";
import { checkRun, RUNNER_HEADERS } from "../src/protocol.ts";

const run = (over: Record<string, unknown> = {}) => JSON.stringify({ protocol: 1, app: "pdf", operation: "compress", options: {}, limits: {}, inputs: [10], instance: "org:org_abc", job: "job_1", org: "org_abc", ...over });

test("a protocol-1 request for the pdf app naming an org's instance passes", () => {
  const c = checkRun(run());
  assert.equal(c.ok, true);
  assert.equal(RUNNER_HEADERS.run, "x-fruit-run");
});

test("everything else is refused with a code", () => {
  const code = (h: string | null) => {
    const c = checkRun(h);
    return c.ok ? "ok" : `${c.status} ${c.code}`;
  };
  assert.equal(code(null), "400 bad_request");
  assert.equal(code("{"), "400 bad_request");
  assert.equal(code(run({ protocol: 2 })), "400 unsupported_protocol");
  assert.equal(code(run({ app: "sample" })), "404 unknown_app");
  assert.equal(code(run({ operation: "Rotate" })), "400 bad_request");
  assert.equal(code(run({ instance: "sign" })), "400 bad_request");
  assert.equal(code(run({ instance: "org:../x" })), "400 bad_request");
  assert.equal(code(run({ inputs: [] })), "400 bad_request");
  assert.equal(code(run({ inputs: [0] })), "400 bad_request");
});
