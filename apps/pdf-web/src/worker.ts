// Fruit PDF's editor on the web (fruit-pdf-web-<env>; from Pagewell's editor-web): a small worker
// in front of the static assets.
//
// - /edit/local and /edit/<docId> answer with the editor page (the page reads the path).
// - The editor's wasm is stored brotli-compressed (pkg/<hash>/*.wasm.br): Workers Static Assets
//   takes files up to 25 MiB, and the raw module is larger. The worker serves it as
//   application/wasm with Content-Encoding: br, passing the bytes through untouched.
// - /edit/<doc_…>?org=<org_…> opens a document from Fruit.work's drive. The page talks to
//   fruit-core's API (api-edge) and accepts an editor token only from fruit-core's console, so the
//   worker writes both into the page and allows the API, and only the API, in connect-src.
// - Everything else is an asset.

export interface Env {
  ASSETS: Fetcher;
  /** fruit-core's API origin; deployed editors derive it from their host name (local runs set it). */
  API_ORIGIN?: string;
  /** fruit-core console origins besides its workers.dev one (space-separated), e.g. its custom domain. */
  CONSOLE_ORIGIN?: string;
}

// The fleet's workers.dev names: <repo>-<service>-<env>.<subdomain>.workers.dev.
const EDITOR_HOST = /^fruit-pdf-web-(stage|prod|dev)\.([a-z0-9-]+\.workers\.dev)$/;
const ORIGIN = /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/;

/** fruit-core's API and console origins this editor deploy pairs with (none where there are none: local). */
export function peers(host: string, env: Pick<Env, "API_ORIGIN" | "CONSOLE_ORIGIN">): { api: string | null; consoles: string[] } {
  const m = host.toLowerCase().match(EDITOR_HOST);
  const api = env.API_ORIGIN && ORIGIN.test(env.API_ORIGIN) ? env.API_ORIGIN : m ? `https://fruit-core-api-edge-${m[1]}.${m[2]}` : null;
  const consoles = (env.CONSOLE_ORIGIN ?? "").split(/\s+/).filter((o) => ORIGIN.test(o));
  // fruit-core's console on workers.dev, and on its custom domain (api-edge's CONSOLE_CUSTOM_DOMAIN).
  if (m) consoles.push(`https://fruit-core-web-console-next-${m[1]}.${m[2]}`);
  if (m && m[1] !== "dev") consoles.push(`https://${m[1]}.fruit.work`);
  return { api, consoles: [...new Set(consoles)] };
}

// The bundle lives under /pkg/<sourceHash>/, so its files can be cached as immutable.
const WASM = /^\/pkg\/[0-9a-f]{16,64}\/fruit_pdf_bridge_bg\.wasm$/;
const DOC_ID = /^\/edit\/([A-Za-z0-9_-]{1,64})\/?$/;
// A share link opened read-only (PW3): the token is the key, checked by the drive API.
const LINK = /^\/l\/([A-Za-z0-9_-]{20,128})\/?$/;
// A signing link (PW6): the signer's page, no account; the token is checked by sign-worker.
const SIGN = /^\/s\/([A-Za-z0-9_-]{20,100})\/?$/;
// A space (PW10): a visitor's page, no account; the token is checked by ai-worker.
const SPACE = /^\/space\/([A-Za-z0-9_-]{32,100})\/?$/;

// The editor runs as wasm and draws on a canvas; it loads nothing from other origins, and
// talks only to its own origin and the drive API.
const csp = (api: string | null) => [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  // The drive API, and its WebSocket for the document's live room (PW5).
  api ? `connect-src 'self' ${api} ${api.replace(/^http/, "ws")}` : "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const escapeAttr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function withHeaders(res: Response, extra: Record<string, string>, init?: ResponseInit & { encodeBody?: "manual" }): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers, ...init });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/" || path === "/edit" || path === "/edit/") {
      return Response.redirect(new URL("/edit/local", url).toString(), 302);
    }

    if (path === "/health") {
      return Response.json({ ok: true, service: "pdf-web" });
    }

    if (DOC_ID.test(path) || LINK.test(path) || SIGN.test(path) || SPACE.test(path)) {
      // `/editor`, not `/editor.html`: the assets' html handling redirects the latter.
      const page = await env.ASSETS.fetch(new URL("/editor", url));
      if (!page.ok) return page;
      const { api, consoles } = peers(url.host, env);
      const html = (await page.text()).replace("__API_ORIGIN__", escapeAttr(api ?? "")).replace("__CONSOLE_ORIGIN__", escapeAttr(consoles.join(" ")));
      return withHeaders(new Response(html, page), {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": csp(api),
        "Cache-Control": "no-cache",
      });
    }

    if (WASM.test(path)) {
      const br = await env.ASSETS.fetch(new URL(`${path}.br`, url));
      if (!br.ok) return br;
      return withHeaders(
        br,
        { "Content-Type": "application/wasm", "Content-Encoding": "br", "Cache-Control": "public, max-age=31536000, immutable" },
        { encodeBody: "manual" },
      );
    }

    if (path.startsWith("/pkg/") && path.endsWith(".br")) {
      return new Response("not found", { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
