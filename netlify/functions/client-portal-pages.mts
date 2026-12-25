// /client-portal-pages/ : lists, opens, saves and deletes the pages a client builds in /client-portal/. The client's private key is the login.
import type { Config, Context } from "@netlify/functions";
import { cleanPage, PAGE_ID, pageId, toWrite, type PageInfo, type SavedPage } from "../../lib/page-drafts.ts";
import { findByKey, pageStore, portalStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";

const MAX_BYTES = 1_000_000;
export const MAX_PAGES = 150;
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
const info = ({ data: _, ...rest }: SavedPage): PageInfo => rest;

export async function handle(req: Request, store: PortalStore, pages: PageStore, now = new Date()): Promise<Response> {
  try {
    const found = await findByKey(store, req.headers.get("x-portal-key") ?? "");
    if (!found) return json({ error: "link" }, 401);
    const client = found.record.id;
    const id = new URL(req.url).searchParams.get("id");
    if (id === null) return req.method === "GET" ? json({ pages: (await pages.list(client)).map(info) }) : json({ error: "page" }, 400);
    if (!PAGE_ID.test(id)) return json({ error: "page" }, 400);

    if (req.method === "GET") {
      const saved = await pages.get(client, id);
      return saved ? json(saved) : json({ error: "page" }, 404);
    }
    if (req.method === "DELETE") { await pages.remove(client, id); return json({ ok: true }); }

    const body = await req.text();
    if (body.length > MAX_BYTES) return json({ error: "size" }, 413);
    let input: { page?: unknown; version?: unknown };
    try { input = JSON.parse(body) ?? {}; } catch { return json({ error: "body" }, 400); }
    const page = cleanPage(input.page);
    if (!page || !id.startsWith(pageId(page.kind))) return json({ error: "body" }, 400);
    const version = typeof input.version === "string" ? input.version : null;
    if (version === null && (await pages.list(client)).length >= MAX_PAGES) return json({ error: "full" }, 409);
    const next: SavedPage = { id, ...page, updatedAt: now.toISOString(), toWrite: toWrite(page.data) };
    const saved = await pages.put(client, next, version);
    // Someone else, or another tab, saved or removed it first.
    if (!saved) return json({ error: "conflict" }, 409);
    return json({ version: saved, info: info(next) });
  } catch (e) {
    console.error("[client-portal-pages]", (e as Error).message);
    return json({ error: "server" }, 500);
  }
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, portalStore(isProduction), pageStore(isProduction));
};

export const config: Config = {
  path: ["/client-portal-pages", "/client-portal-pages/"],
  method: ["GET", "PUT", "DELETE"],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
