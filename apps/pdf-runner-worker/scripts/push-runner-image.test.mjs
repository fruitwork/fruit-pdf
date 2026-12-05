// The pin and wrangler.jsonc name the same runner image (the build's check).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

test("pin and wrangler.jsonc agree on the pdf-runner image", () => {
  const r = spawnSync(process.execPath, [new URL("./push-runner-image.mjs", import.meta.url).pathname, "check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const pin = JSON.parse(readFileSync(new URL("../runner/runner-image.pin.json", import.meta.url), "utf8"));
  assert.match(r.stdout, new RegExp(`fruit-pdf-pdf-runner:${pin.sourceHash} \\(2 environments\\)`));
});
