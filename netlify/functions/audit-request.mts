// /api/audit-request : saves a free audit request. One per business; the same email can ask for several businesses.
import { createHash } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import { auditDb, type AuditDb } from "../lib/audit.mts";

const AD_KEYS = ["fbclid", "gclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** "example.com/about" -> "https://example.com/about"; blank when it isn't a web address. */
export function cleanWebsite(raw: string): string {
  if (!raw) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(u.protocol) && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !u.username ? u.href : "";
  } catch {
    return "";
  }
}

export async function handle(req: Request, db: AuditDb | null, o: { isTest: boolean; ip: string }): Promise<Response> {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
    if (!b || typeof b !== "object") throw new Error();
  } catch {
    return json({ error: "Please try again." }, 400);
  }
  const get = (k: string, max: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  if (get("company_fax", 50)) return json({ result: "saved" }); // hidden box, only bots fill it in

  const business = get("business", 120), listing = get("listing", 150), email = get("email", 255).toLowerCase(), town = get("town", 120);
  const placeId = /^[\w-]{10,300}$/.test(get("placeId", 300)) ? get("placeId", 300) : "";
  const typedSite = get("website", 300), website = cleanWebsite(typedSite);
  if (!business) return json({ error: "Please enter your business name." }, 400);
  if (!listing) return json({ error: "Please enter your Google Business Profile name." }, 400);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
  if (!placeId && !town) return json({ error: "Please enter your town so we audit the right business." }, 400);
  if (!placeId && typedSite && !website) return json({ error: "Please check your website address." }, 400);
  if (!db) return json({ error: "unavailable" }, 503);

  const ad: Record<string, string> = {};
  const sent = (b.ad && typeof b.ad === "object" ? b.ad : {}) as Record<string, unknown>;
  for (const k of AD_KEYS) if (typeof sent[k] === "string" && sent[k]) ad[k] = (sent[k] as string).slice(0, 300);

  try {
    const result = await db.submit({
      is_test: o.isTest, business_name: business, listing_name: listing, place_id: placeId, address: get("address", 300), town, website,
      phone: get("phone", 40), email, marketing_ok: b.marketing === true, ad,
      visitor: createHash("sha256").update(`free-audit:${o.ip}`).digest("hex").slice(0, 32),
    });
    return json({ result }, result === "duplicate" ? 409 : 200);
  } catch (e) {
    console.error("[audit-request]", (e as Error).message);
    return json({ error: "unavailable" }, 503);
  }
}

export default async (req: Request, context: Context) => {
  const key = Netlify.env.get("AUDIT_DB_KEY");
  return handle(req, key ? auditDb(key) : null, { isTest: context.deploy.context !== "production", ip: context.ip });
};

export const config: Config = {
  path: "/api/audit-request",
  method: "POST",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
