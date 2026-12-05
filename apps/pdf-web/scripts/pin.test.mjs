// editor-artifact.pin.json may only name a bundle of this repository's editor-artifacts release.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkPin } from "./editor-artifact.mjs";

const hash = "0123456789abcdef0123456789abcdef";
const good = { url: `https://github.com/fruitwork/fruit-pdf/releases/download/editor-artifacts/editor-${hash}.tar.gz`, sha256: "a".repeat(64), sourceHash: hash };

test("the committed pin names one of this repository's bundles", () => {
  const pin = JSON.parse(readFileSync(new URL("../editor-artifact.pin.json", import.meta.url), "utf8"));
  assert.equal(checkPin(pin), null);
});

test("a pin elsewhere, or for another bundle, is refused", () => {
  assert.equal(checkPin(good), null);
  assert.match(checkPin({ ...good, url: good.url.replace("fruitwork/fruit-pdf", "someone/else") }), /editor-artifacts release/);
  assert.match(checkPin({ ...good, sourceHash: "f".repeat(32) }), /different bundles/);
  assert.match(checkPin({ ...good, sha256: "nope" }), /sha256/);
  assert.match(checkPin({ url: good.url }), /no sha256/);
});
