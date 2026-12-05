// The live session on a deployed stage (FP5, with fruit-core's FC7 relay): a person has a drive
// document open in the real editor; their MCP client (a scripted OAuth client, as Claude would be)
// calls the PDF app's tools on it, and they run in that tab: a read comes back, a change shows as a
// card with Undo, a page delete asks first (no, then yes), and once the tab is gone the call asks
// for the document to be opened (the PDF app's tools have no cloud executor until its runner).
//
//   EDITOR_URL=https://fruit-pdf-web-stage.<sub>.workers.dev LIVE_DRIVE=1 pnpm e2e specs/session-live.spec.mjs
// Tokens stay in this process and the editor tab; they are never printed.
import { expect, test } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";

import { fixturePdf } from "../../../apps/pdf-web/scripts/fixture.mjs";

const external = process.env.EDITOR_URL || "";
const API = external.replace("fruit-pdf-web-", "fruit-core-api-edge-").replace(/\/$/, "");
const REDIRECT = "http://localhost:8976/callback";

test.skip(!external || process.env.LIVE_DRIVE !== "1", "needs EDITOR_URL and LIVE_DRIVE=1 (a deployed stage)");

async function call(token, method, path, { body, headers = {}, json } = {}) {
  const h = new Headers(headers);
  if (token) h.set("authorization", `Bearer ${token}`);
  if (json !== undefined) {
    h.set("content-type", "application/json");
    body = JSON.stringify(json);
  }
  return fetch(API + path, { method, headers: h, body, redirect: "manual" });
}
const data = async (res) => (await res.json()).data;

let rpc = 0;
async function mcp(bearer, method, params) {
  const res = await call(bearer, "POST", "/mcp", { json: { jsonrpc: "2.0", id: ++rpc, method, ...(params ? { params } : {}) }, headers: { accept: "application/json, text/event-stream" } });
  expect(res.status, `${method}`).toBe(200);
  return (await res.json()).result;
}
const tool = async (bearer, name, args) => (await mcp(bearer, "tools/call", { name, arguments: args }))?.structuredContent;

test("an agent's tool calls run in the person's open editor: reads, changes with Undo, and a delete that asks first", async ({ page }) => {
  // The person, an org and a 4-page document.
  const run = Date.now().toString(36);
  const s = await data(await call(null, "POST", "/v1/auth/login/start", { json: { email: `pw-e2e-session-${run}@example.com` } }));
  expect(s.delivery.mode, "this environment must return login codes inline").toBe("local_debug");
  const token = (await data(await call(null, "POST", "/v1/auth/login/complete", { json: { challengeId: s.challengeId, code: s.delivery.code } }))).token;
  const orgId = (await data(await call(token, "POST", "/v1/organizations", { json: { name: "Session live", slug: `session-live-${run}` } }))).organization.id;
  const up = await call(token, "POST", `/v1/organizations/${orgId}/documents?name=Live%20session.pdf`, { body: fixturePdf(4), headers: { "content-type": "application/pdf", "x-fruit-core-page-count": "4" } });
  expect(up.status).toBe(201);
  const doc = (await data(up)).document;

  // Their MCP client, connected by OAuth (the consent step through the API; mcp-live covers the page).
  const client = await (await call(null, "POST", "/oauth/register", { json: { client_name: `Session live agent ${run}`, redirect_uris: [REDIRECT] } })).json();
  const verifier = randomBytes(32).toString("base64url");
  const params = { response_type: "code", client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", state: "s", scope: "fruit-core", resource: `${API}/mcp` };
  const back = new URL((await data(await call(token, "POST", "/v1/mcp/oauth/approve", { json: { params, orgId } }))).redirectTo);
  const form = new URLSearchParams({ grant_type: "authorization_code", code: back.searchParams.get("code"), redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: verifier });
  const agent = (await (await call(null, "POST", "/oauth/token", { body: form.toString(), headers: { "content-type": "application/x-www-form-urlencoded" } })).json()).access_token;
  expect(agent).toMatch(/^pwo_at_/);
  await mcp(agent, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "session-live", version: "1" } });

  // The PDF app's tools run in a session (its catalog, registered by app-register).
  const listed = (await tool(agent, "tool_search", { app: "pdf", query: "rotate" }))?.tools ?? [];
  expect(listed.find((t) => t.name === "page_rotate")?.executors).toEqual(["session"]);

  // With no tab open, a session tool asks for the document to be opened.
  expect((await tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "doc_inspect" }))?.error?.code).toBe("session_required");

  // The person opens it (the editor gets what the console's Open hands it: an app token).
  const editorToken = (await data(await call(token, "POST", "/v1/auth/app-tokens", { json: { appId: "pdf", orgId, documentId: doc.id } }))).token;
  await page.addInitScript(([apiBase, org, t]) => sessionStorage.setItem("fruit-pdf.session", JSON.stringify({ token: t, apiBase, orgId: org })), [API, orgId, editorToken]);
  await page.goto(`/edit/${doc.id}?org=${orgId}`);
  await page.waitForFunction(() => window.fruitPdf?.session?.tools > 100, null, { timeout: 150_000 });

  // A read runs in the tab and its result comes back.
  const inspected = await tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "doc_inspect", target: "session" });
  expect(inspected?.executor).toBe("session");
  expect(inspected?.result?.result?.[0]?.document?.pages).toBe(4);

  // A change: the open document only, as a card with Undo; nothing is saved.
  const rotated = await tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "page_rotate", arguments: { degrees: 90, pages: [2] } });
  expect(rotated).toMatchObject({ executor: "session", result: { changed: true, saved: false } });
  const card = page.locator("#edit-log li.step.agent", { hasText: "page rotate" });
  await expect(card).toBeVisible();
  await expect(card.locator(".step-state")).toHaveText("Changed (not saved yet)");
  await card.getByRole("button", { name: "Undo" }).click();
  await expect(card.locator(".step-state")).toHaveText("Undone");
  expect(await page.evaluate(() => window.fruitPdf.assistant.edits.length)).toBe(0);

  // Deleting a page asks first. No: the agent hears it.
  const refused = tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "page_delete", arguments: { pages: [1] } });
  const ask = page.locator("#edit-log li.step.confirm").last();
  await expect(ask).toContainText("An agent wants to: page delete");
  await ask.getByRole("button", { name: "No" }).click();
  expect((await refused)?.error?.code).toBe("declined");

  // Yes: the page goes, in the tab.
  const deleted = tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "page_delete", arguments: { pages: [1] } });
  const ask2 = page.locator("#edit-log li.step.confirm").last();
  await expect(ask2.getByRole("button", { name: "Yes, do it" })).toBeVisible();
  await ask2.getByRole("button", { name: "Yes, do it" }).click();
  expect(await deleted).toMatchObject({ executor: "session", result: { changed: true } });
  expect((await tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "doc_inspect" }))?.result?.result?.[0]?.document?.pages).toBe(3);
  // The drive still has the 4-page version: the person has not saved.
  expect((await data(await call(token, "GET", `/v1/organizations/${orgId}/documents/${doc.id}`))).document.currentVersion).toBe(1);

  // The tab closes: the agent is asked to open the document again.
  await page.close();
  await expect.poll(async () => (await tool(agent, "tool_call", { documentId: doc.id, app: "pdf", name: "doc_inspect" }))?.error?.code, { timeout: 20_000 }).toBe("session_required");
});
