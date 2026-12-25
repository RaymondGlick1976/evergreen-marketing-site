// /client-portal-pages/ : lists, opens, saves, deletes and publishes the pages a client builds in /client-portal/. The client's private key is the login.
import type { Config, Context } from "@netlify/functions";
import { cleanPage, PAGE_ID, PAGE_KINDS, pageId, publicPath, toWrite, type PageInfo, type SavedPage } from "../../lib/page-drafts.ts";
import { fileStore, findByKey, pageStore, portalStore, type FileStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";
import { loadPage, PublishError, publishPage, website } from "../lib/publish-page.mts";
import { siteRepo, type SiteRepo } from "../lib/site-repo.mts";

const MAX_BYTES = 1_000_000;
export const MAX_PAGES = 150;
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
const info = ({ data: _, ...rest }: SavedPage): PageInfo => rest;

export async function handle(req: Request, store: PortalStore, pages: PageStore, files: FileStore, repo: SiteRepo | null, isProduction: boolean, now = new Date()): Promise<Response> {
  try {
    const found = await findByKey(store, req.headers.get("x-portal-key") ?? "");
    if (!found) return json({ error: "link" }, 401);
    const { record } = found, client = record.id, link = record.site;
    const id = new URL(req.url).searchParams.get("id");
    if (id === null) {
      if (req.method !== "GET") return json({ error: "page" }, 400);
      // The pages here still open when the website can't be reached.
      const [all, site] = await Promise.all([pages.list(client), link && repo ? website(repo, link).catch((e) => { console.error("[client-portal-pages] website", (e as Error).message); return null; }) : null]);
      return json({ pages: all.map(info), site: site && { ...site, test: !isProduction }, siteDown: !!link && !site });
    }
    if (!PAGE_ID.test(id)) return json({ error: "page" }, 400);

    if (req.method === "GET") {
      const saved = await pages.get(client, id);
      return saved ? json(saved) : json({ error: "page" }, 404);
    }
    if (req.method === "DELETE") { await pages.remove(client, id); return json({ ok: true }); }

    const body = await req.text();
    if (body.length > MAX_BYTES) return json({ error: "size" }, 413);
    let input: { page?: unknown; version?: unknown; do?: unknown; slug?: unknown; replace?: unknown };
    try { input = JSON.parse(body) ?? {}; } catch { return json({ error: "body" }, 400); }

    if (req.method === "POST") {
      if (!link || !repo) return json({ error: "no-site" }, 409);
      if (input.do === "load") {
        if ((await pages.list(client)).length >= MAX_PAGES) return json({ error: "full" }, 409);
        const kind = PAGE_KINDS.find((k) => id.startsWith(pageId(k)))!;
        const loaded = await loadPage(repo, link, id, kind, String(input.slug ?? ""), now);
        const version = await pages.put(client, loaded, null);
        return version ? json({ page: loaded, version, info: info(loaded) }) : json({ error: "conflict" }, 409);
      }
      if (input.do !== "publish") return json({ error: "body" }, 400);
      const current = await pages.get(client, id);
      if (!current) return json({ error: "page" }, 404);
      if (current.version !== input.version) return json({ error: "conflict" }, 409);
      const { live, url } = await publishPage(repo, link, files, record, current.page, input.replace);
      // It's on the website now. Note that on the newest save, in case they kept typing.
      for (let i = 0; i < 5; i++) {
        const newest = await pages.get(client, id);
        if (!newest) break;
        const next = { ...newest.page, live };
        const version = await pages.put(client, next, newest.version);
        if (version) return json({ version, info: info(next), url: url && isProduction ? url + publicPath(next) : "" });
      }
      throw new Error("Published, but couldn't note it on the page");
    }
    const page = cleanPage(input.page);
    if (!page || !id.startsWith(pageId(page.kind))) return json({ error: "body" }, 400);
    const version = typeof input.version === "string" ? input.version : null;
    if (version === null && (await pages.list(client)).length >= MAX_PAGES) return json({ error: "full" }, 409);
    // A page that's on the website keeps its address when its title changes.
    const live = version === null ? undefined : (await pages.get(client, id))?.page;
    const next: SavedPage = { id, ...page, ...(live?.live ? { slug: live.slug, live: live.live } : {}), updatedAt: now.toISOString(), toWrite: toWrite(page.data) };
    const saved = await pages.put(client, next, version);
    // Someone else, or another tab, saved or removed it first.
    if (!saved) return json({ error: "conflict" }, 409);
    return json({ version: saved, info: info(next) });
  } catch (e) {
    if (e instanceof PublishError) return json({ error: e.message, ...e.detail }, e.status);
    console.error("[client-portal-pages]", (e as Error).message);
    return json({ error: "server" }, 500);
  }
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, portalStore(isProduction), pageStore(isProduction), fileStore(isProduction), siteRepo(Netlify.env.get("GITHUB_TOKEN"), isProduction), isProduction);
};

export const config: Config = {
  path: ["/client-portal-pages", "/client-portal-pages/"],
  method: ["GET", "PUT", "POST", "DELETE"],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
