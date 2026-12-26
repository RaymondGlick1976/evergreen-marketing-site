// /api/audit-listing?q= : Google listings to pick from on the free audit form.
import type { Config } from "@netlify/functions";
import { auditDb, findListings, type AuditDb, type Listing } from "../lib/audit.mts";

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Whenever this can't answer, the form asks for the town and website instead. */
export async function handle(req: Request, db: AuditDb | null, find: ((q: string) => Promise<Listing[]>) | null): Promise<Response> {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 150);
  if (q.length < 3) return json({ error: "too_short" }, 400);
  if (!db || !find) return json({ error: "unavailable" }, 503);
  try {
    if (!(await db.lookupAllowed())) return json({ error: "unavailable" }, 503);
    return json({ listings: await find(q) });
  } catch (e) {
    console.error("[audit-listing]", (e as Error).message);
    return json({ error: "unavailable" }, 503);
  }
}

export default async (req: Request) => {
  const key = Netlify.env.get("AUDIT_DB_KEY"), login = Netlify.env.get("DATAFORSEO_LOGIN"), password = Netlify.env.get("DATAFORSEO_PASSWORD");
  return handle(req, key ? auditDb(key) : null, login && password ? (q) => findListings(q, login, password) : null);
};

export const config: Config = {
  path: "/api/audit-listing",
  method: "GET",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
