// The live session's decisions (FP5, public/session.js): which tools ask first, what goes back to
// the agent, and how one relayed call is answered. The room and the editor are faked.
import assert from "node:assert/strict";
import test from "node:test";

import { answerCall, describeCall, loadCatalog, needsConfirm, RESULT_MAX_CHARS, resultFor } from "../public/session.js";
import { readToolCatalog } from "./tool-catalog.mjs";

const catalog = new Map(readToolCatalog().tools.map((t) => [t.name, { readOnly: t.readOnly }]));
const call = (tool, args = {}, extra = {}) => ({ type: "session.call", callId: "c1", app: "pdf", tool, args, timeoutMs: 60_000, ...extra });

function deps(overrides = {}) {
  const seen = { runs: [], shown: 0 };
  return {
    seen,
    catalog,
    canSave: () => true,
    show: () => seen.shown++,
    runAgentCall: async (c) => {
      seen.runs.push(c);
      return { ok: true, changed: !c.readOnly, result: [{ ok: true }] };
    },
    ...overrides,
  };
}

test("removing for good asks first; plain changes and reads do not", () => {
  for (const t of ["page_delete", "content_delete", "attachment_delete", "doc_remove_hidden", "links_remove", "doc_flatten", "form_reset", "pdfa_convert", "standards_remove_id"]) assert.equal(needsConfirm(t), true, t);
  for (const t of ["page_rotate", "page_move", "text_find", "doc_inspect", "form_fill", "bookmark_add"]) assert.equal(needsConfirm(t), false, t);
  // Every confirmed tool is a writing tool of the catalog.
  for (const [name, def] of catalog) if (needsConfirm(name)) assert.equal(def.readOnly, false, name);
});

test("a card says the tool and its arguments, short, as text", () => {
  assert.equal(describeCall("doc_inspect", {}), "doc inspect");
  assert.equal(describeCall("page_rotate", { degrees: 90 }), 'page rotate {"degrees":90}');
  assert.ok(describeCall("text_find", { query: "x".repeat(1000) }).endsWith("…"));
});

test("a result goes back whole, or cut and marked", () => {
  assert.deepEqual(resultFor({ changed: true, result: [1] }), { changed: true, result: [1], saved: false });
  assert.deepEqual(resultFor({ changed: false, result: [1] }), { changed: false, result: [1] });
  const big = resultFor({ changed: false, result: "y".repeat(RESULT_MAX_CHARS + 10) });
  assert.equal(big.truncated, true);
  assert.equal(big.result.length, RESULT_MAX_CHARS);
});

test("a read-only tool runs at once and answers its result", async () => {
  const d = deps();
  const reply = await answerCall(call("doc_inspect"), d);
  assert.deepEqual(reply, { type: "session.result", callId: "c1", ok: true, result: { changed: false, result: [{ ok: true }] } });
  assert.equal(d.seen.runs[0].confirm, false);
  assert.equal(d.seen.shown, 1);
});

test("a writing tool changes the open document; a destructive one asks, with less time than the relay waits", async () => {
  const d = deps();
  const rotated = await answerCall(call("page_rotate", { degrees: 90 }), d);
  assert.deepEqual(rotated.result, { changed: true, result: [{ ok: true }], saved: false });
  await answerCall(call("page_delete", { pages: [2] }), d);
  assert.equal(d.seen.runs[1].confirm, true);
  assert.equal(d.seen.runs[1].timeoutMs, 58_000);
  assert.equal(d.seen.runs[1].text, 'page delete {"pages":[2]}');
});

test("the person's no, a busy assistant or a failure is the agent's answer", async () => {
  for (const [code, message] of [["declined", "no"], ["busy", "busy"], ["tool_failed", "boom"]]) {
    const reply = await answerCall(call("page_delete", { pages: [1] }), deps({ runAgentCall: async () => ({ ok: false, code, message }) }));
    assert.deepEqual(reply, { type: "session.result", callId: "c1", ok: false, error: { code, message } });
  }
});

test("a tab that cannot save refuses writing tools, not reads", async () => {
  const d = deps({ canSave: () => false });
  assert.equal((await answerCall(call("page_rotate", { degrees: 90 }), d)).error.code, "read_only");
  assert.equal((await answerCall(call("text_find", { query: "a" }), d)).ok, true);
  assert.equal(d.seen.runs.length, 1);
});

test("unknown tools are refused; other apps' calls and other events are not answered", async () => {
  const d = deps();
  assert.equal((await answerCall(call("rm_rf"), d)).error.code, "unknown_tool");
  assert.equal(await answerCall(call("doc_inspect", {}, { app: "sample" }), d), null);
  assert.equal(await answerCall({ type: "presence", people: [] }, d), null);
  // Arguments that are not an object run as none.
  await answerCall(call("doc_inspect", [1, 2]), d);
  assert.deepEqual(d.seen.runs.at(-1).args, {});
});

test("the catalog the tab offers is /tools.json's names and read-only flags", async () => {
  const fake = async (url) => ({ ok: url === "/tools.json", status: 200, json: async () => ({ tools: [{ name: "a", readOnly: true }, { name: "b", readOnly: false }, { nope: 1 }] }) });
  const c = await loadCatalog(fake);
  assert.deepEqual([...c], [["a", { readOnly: true }], ["b", { readOnly: false }]]);
  await assert.rejects(loadCatalog(async () => ({ ok: false, status: 404 })), /404/);
});
