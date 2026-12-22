// /openings-admin/ : Raymond sets how many new customers can reserve, and sees who has.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import { blobStore, reservationsSince, type OpeningsStore } from "../lib/openings.mts";
import { esc, page } from "../lib/page.mts";
import { SERVICES } from "../lib/services.mts";
import { stripeClient, usableKey } from "../lib/stripe.mts";

const PATH = "/openings-admin/";
const COOKIE = "openings_admin";
const HOURS = 12;
export const MIN_PASSCODE = 12;

const same = (a: string, b: string) => {
  const h = (s: string) => createHmac("sha256", "compare").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};
const sign = (passcode: string, expires: string) => createHmac("sha256", passcode).update(`openings-admin:${expires}`).digest("hex");
const signedIn = (req: Request, passcode: string, now: number) => {
  const [expires, sig] = (new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9]+)\\.([0-9a-f]{64})(?:;|$)`).exec(req.headers.get("cookie") ?? "") ?? []).slice(1);
  return !!expires && Number(expires) > now && same(sig, sign(passcode, expires));
};
const back = (cookie?: string) => new Response(null, { status: 303, headers: { Location: PATH, "Cache-Control": "no-store", ...(cookie ? { "Set-Cookie": cookie } : {}) } });

const login = (error = "", status = 200) => page("Openings", `<h1>Openings</h1><form method="post" action="${PATH}">${error ? `<div class="err" role="alert">${error}</div>` : ""}
<p><label>Passcode<input type="password" name="passcode" required autocomplete="current-password"></label></p><button class="btn" name="do" value="login">Sign in</button></form>`, status);

export async function handle(req: Request, passcode: string | undefined, key: string | null, store: OpeningsStore, isProduction: boolean, now = Date.now()): Promise<Response> {
  if (!passcode || passcode.length < MIN_PASSCODE) return page("Openings", `<h1>Not set up yet</h1><p>Add a variable named ADMIN_PASSCODE in Netlify, at least ${MIN_PASSCODE} characters long, then redeploy the site.</p>`, 503);
  const data = req.method === "POST" ? await req.formData() : null;

  if (data?.get("do") === "login") {
    if (!same(String(data.get("passcode") ?? ""), passcode)) return login("That passcode isn't right.", 401);
    const expires = String(now + HOURS * 3600_000);
    return back(`${COOKIE}=${expires}.${sign(passcode, expires)}; Path=${PATH}; Max-Age=${HOURS * 3600}; HttpOnly; Secure; SameSite=Strict`);
  }
  if (!signedIn(req, passcode, now)) return login("", data ? 401 : 200);
  if (data?.get("do") === "logout") return back(`${COOKIE}=; Path=${PATH}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);
  if (data?.get("do") === "set") {
    const raw = String(data.get("spots") ?? "");
    if (!/^\d{1,3}$/.test(raw)) return page("Openings", `<h1>Please enter a number from 0 to 999</h1><p><a href="${PATH}">Go back</a></p>`, 400);
    // A new number starts a fresh count: only reservations from now on use it up.
    await store.write({ spots: Number(raw), since: Math.floor(now / 1000) });
    return back();
  }

  if (!key) return page("Openings", `<h1>Stripe isn't connected</h1><p>Check STRIPE_SECRET_KEY in Netlify.</p>`, 503);
  const o = await store.read();
  const stripe = stripeClient(key);
  let all;
  try { all = await reservationsSince(stripe, Math.min(o?.since ?? Infinity, Math.floor(now / 1000) - 90 * 86400)); }
  catch (e) { console.error("[openings-admin]", (e as Error).message); return page("Openings", `<h1>Couldn't read reservations</h1><p>Stripe didn't answer. Please refresh in a minute.</p>`, 502); }
  const used = o ? all.filter((r) => r.created >= o.since).length : 0;
  const left = o ? Math.max(0, o.spots - used) : 0;
  const dash = isProduction ? "https://dashboard.stripe.com/" : "https://dashboard.stripe.com/test/";
  const rows = all.map((r) => {
    const m = r.metadata ?? {};
    const when = new Date(r.created * 1000).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" });
    return `<li><strong>${esc(m.business ?? "")}</strong>, ${esc(SERVICES[m.service]?.name ?? m.service ?? "")}<br>${esc(m.name ?? "")}, ${esc(m.phone ?? "")}, ${esc(r.customer_details?.email ?? "")}<br>Google: ${esc(m.profile ?? "")}<br><span class="small">${when}${r.customer ? ` &middot; <a href="${dash}customers/${encodeURIComponent(r.customer)}">Open in Stripe</a>` : ""}</span></li>`;
  }).join("");
  return page("Openings", `<h1>${left ? `${left} spot${left === 1 ? "" : "s"} open` : "List is full"}</h1>
<p>${!o ? "You haven't set a number yet, so visitors see the waiting list." : left ? "Visitors can reserve a spot now." : "Visitors see the waiting list."}${o ? ` ${used} reserved since you last set the number.` : ""}</p>
<form method="post" action="${PATH}"><p><label>How many spots are open right now?<input type="number" name="spots" min="0" max="999" required value="${left}"></label></p>
<button class="btn" name="do" value="set">Save</button></form><p class="small">Enter 0 to close the list. Each reservation takes one spot by itself.</p>
<h2>Reservations, last 90 days</h2>${rows ? `<ul class="rows">${rows}</ul>` : "<p>None yet.</p>"}
<form method="post" action="${PATH}"><button class="link" name="do" value="logout">Sign out</button></form>`);
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, Netlify.env.get("ADMIN_PASSCODE"), usableKey(Netlify.env.get("STRIPE_SECRET_KEY"), isProduction), blobStore(isProduction), isProduction);
};

export const config: Config = {
  path: ["/openings-admin", "/openings-admin/"],
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
