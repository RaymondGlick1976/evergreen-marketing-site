// /client-portal-data/ : loads and saves the answers behind /client-portal/. The client's private key is the login.
import type { Config, Context } from "@netlify/functions";
import { cleanData } from "../../lib/portal-fields.ts";
import { dropUnused, fileStore, findByKey, pageStore, portalStore, type ClientRecord, type FileStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";

const MAX_BYTES = 1_000_000;
const QUIET_MS = 10 * 60_000;
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });

/** Tells Raymond through the site's contact form, like a reservation. Never blocks the client. */
async function notify(r: ClientRecord, origin: string, isProduction: boolean) {
  const f = (k: string) => (typeof r.data.fields[k] === "string" ? (r.data.fields[k] as string) : "");
  try {
    const res = await fetch(`${origin}/`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({
      "form-name": "contact", name: f("contactName") || r.name, phone: f("contactPhone") || f("phone"), email: f("contactEmail") || f("email"), town: f("city"),
      message: `${isProduction ? "" : "TEST. "}${r.name} sent their client information. See ${origin}/client-portal-admin/`,
    }) });
    if (!res.ok) console.error("[client-portal] form", res.status);
  } catch (e) { console.error("[client-portal] notify", (e as Error).message); }
}

export async function handle(req: Request, store: PortalStore, files: FileStore, pages: PageStore, isProduction: boolean, now = new Date()): Promise<Response> {
  try {
    const found = await findByKey(store, req.headers.get("x-portal-key") ?? "");
    if (!found) return json({ error: "link" }, 401);
    const { record, version } = found;
    if (req.method === "GET") return json({ name: record.name, data: record.data, version, finishedAt: record.finishedAt ?? null });

    const body = await req.text();
    if (body.length > MAX_BYTES) return json({ error: "size" }, 413);
    let input: { data?: unknown; version?: unknown; finish?: unknown };
    try { input = JSON.parse(body) ?? {}; } catch { return json({ error: "body" }, 400); }
    if (!input.data || typeof input.data !== "object") return json({ error: "body" }, 400);
    // Someone else, or another tab, saved after this page loaded: don't overwrite their answers.
    if (input.version !== version) return json({ error: "conflict" }, 409);

    const finish = input.finish === true;
    const next: ClientRecord = { ...record, data: cleanData(input.data), updatedAt: now.toISOString(), ...(finish ? { finishedAt: now.toISOString() } : {}) };
    const saved = await store.put(next, version);
    if (!saved) return json({ error: "conflict" }, 409);
    // The answers are saved either way, so a leftover file is only worth a note in the log.
    await dropUnused(files, pages, record.id, record.data, next.data).catch((e) => console.error("[client-portal] cleanup", (e as Error).message));
    if (finish && now.getTime() - Date.parse(record.finishedAt ?? "1970-01-01") > QUIET_MS) await notify(next, new URL(req.url).origin, isProduction);
    return json({ version: saved, finishedAt: next.finishedAt ?? null });
  } catch (e) {
    console.error("[client-portal]", (e as Error).message);
    return json({ error: "server" }, 500);
  }
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, portalStore(isProduction), fileStore(isProduction), pageStore(isProduction), isProduction);
};

export const config: Config = {
  path: ["/client-portal-data", "/client-portal-data/"],
  method: ["GET", "PUT"],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
