// The live session (FP5, with fruit-core's FC7 relay): this tab offers the engine's tools to the
// person's agents. On every (re)connection to the document's room it registers the tools of the
// app's catalog (/tools.json, the same catalog core's MCP gateway lists); fruit-core then relays an
// agent's `tool_call` for this document here (`session.call`) when this person has the document
// open, and this tab answers (`session.result`).
//
// - Only this person's agents reach this tab (core relays to the caller's own tabs only).
// - A read-only tool runs at once. A writing tool changes the open document only, as a card in the
//   assistant's Edit tab with Undo; nothing is saved until the person saves. Tools that remove
//   content or settings for good ask first (a confirm card), and the agent hears no when the
//   person says no or does not answer before the relay stops waiting.
// - A tab that cannot save (someone else is editing, or the person can only comment) refuses
//   writing tools: `read_only`. Everything shown is text, never HTML.

export const APP_ID = "pdf";
/** Results above this (JSON characters) go back cut, with `truncated: true` (core's limit is 256 KiB). */
export const RESULT_MAX_CHARS = 200_000;
const ARGS_SHOWN = 300;

/**
 * Tools that remove content, structure or settings for good, or rewrite the whole file: the person
 * says yes first. Everything else is a plain change (it can be undone, and nothing is saved).
 */
export function needsConfirm(tool) {
  return /(^|_)(delete|remove|flatten|reset)(_|$)/.test(tool) || ["pdfa_convert", "xfa_to_static", "doc_convert_colours", "content_update", "standards_remove_id", "doc_revisions"].includes(tool);
}

/** A tool call in words, for its card: the tool and its arguments, short. */
export function describeCall(tool, args) {
  const shown = args && typeof args === "object" && Object.keys(args).length ? JSON.stringify(args) : "";
  const words = tool.replace(/_/g, " ");
  if (!shown) return words;
  return `${words} ${shown.length > ARGS_SHOWN ? `${shown.slice(0, ARGS_SHOWN)}…` : shown}`;
}

/** What goes back to the agent for a tool's output: as is, or cut with `truncated: true`. */
export function resultFor(out) {
  const result = { changed: Boolean(out.changed), result: out.result ?? null, ...(out.changed ? { saved: false } : {}) };
  const text = JSON.stringify(result);
  if (text.length <= RESULT_MAX_CHARS) return result;
  return { changed: result.changed, ...(out.changed ? { saved: false } : {}), truncated: true, result: text.slice(0, RESULT_MAX_CHARS) };
}

/**
 * The answer to one `session.call`, or null when it is not for this app. `deps`:
 * `catalog` (Map name → {readOnly}), `canSave()`, `runAgentCall(call)` (assistant.js), `show()`.
 */
export async function answerCall(ev, { catalog, canSave, runAgentCall, show }) {
  if (ev?.type !== "session.call" || ev.app !== APP_ID || typeof ev.callId !== "string") return null;
  const fail = (code, message) => ({ type: "session.result", callId: ev.callId, ok: false, error: { code, message } });
  const def = catalog.get(ev.tool);
  if (!def) return fail("unknown_tool", `This tab has no tool ${ev.tool}`);
  const args = ev.args && typeof ev.args === "object" && !Array.isArray(ev.args) ? ev.args : {};
  if (!def.readOnly && !canSave()) return fail("read_only", "This tab cannot change the document now: someone else is editing it, or the person can only comment");
  show();
  // The confirm card goes away a little before the relay stops waiting, so the answer still arrives.
  const timeoutMs = Math.max(1000, (Number(ev.timeoutMs) || 30_000) - 2000);
  const out = await runAgentCall({ tool: ev.tool, args, readOnly: def.readOnly, confirm: !def.readOnly && needsConfirm(ev.tool), text: describeCall(ev.tool, args), timeoutMs });
  if (!out.ok) return fail(out.code ?? "tool_failed", out.message ?? "The tool failed");
  return { type: "session.result", callId: ev.callId, ok: true, result: resultFor(out) };
}

/** The catalog this tab offers: name → {readOnly}, from the app's /tools.json. */
export async function loadCatalog(fetchImpl = fetch) {
  const res = await fetchImpl("/tools.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`tools.json: ${res.status}`);
  const body = await res.json();
  return new Map((body?.tools ?? []).filter((t) => typeof t?.name === "string").map((t) => [t.name, { readOnly: t.readOnly === true }]));
}

/**
 * Start the live session on the room `review` (review.js's handle), running calls through
 * `assistant` (assistant.js's handle). Returns {tools, calls} for tests, or null without a catalog.
 */
export async function startLiveSession({ review, assistant }) {
  let catalog;
  try {
    catalog = await loadCatalog();
  } catch {
    return null; // no catalog: agents use the cloud (or nothing) for this document
  }
  const state = { registered: 0, calls: 0 };
  const show = () => {
    const side = document.getElementById("ask");
    if (side.hidden) document.getElementById("ask-toggle")?.click();
    document.getElementById("tab-edit")?.setAttribute("aria-selected", "true");
    document.getElementById("tab-ask")?.setAttribute("aria-selected", "false");
    document.getElementById("edit-pane").hidden = false;
    document.getElementById("ask-pane").hidden = true;
  };
  review.onEvent((ev) => {
    if (ev?.type === "session.registered" && ev.app === APP_ID) state.registered = ev.tools;
    if (ev?.type !== "session.call") return;
    state.calls++;
    void answerCall(ev, { catalog, canSave: () => review.canSave, runAgentCall: assistant.runAgentCall, show }).then((reply) => {
      if (reply) review.send(reply);
    });
  });
  review.onOpen(() => review.send({ type: "session.register", app: APP_ID, tools: [...catalog.keys()] }));
  return {
    get tools() {
      return state.registered;
    },
    get calls() {
      return state.calls;
    },
  };
}
