// /order-complete/ : where Stripe sends buyers. Kit buyers download here; subscribers get their sign-in links.
import type { Config, Context } from "@netlify/functions";
import { CRM_URL, PAGE_BUILDER_URL, RANK_LOGIN_URL, SUPPORT_EMAIL } from "../lib/catalog.mts";
import { blobStore, isReservation, type OpeningsStore, type Reservation } from "../lib/openings.mts";
import { esc, page } from "../lib/page.mts";
import { reservationMade, type Reserver } from "../lib/reservation-lead.mts";
import { SERVICES } from "../lib/services.mts";
import { getSession, isPaidKit, SESSION_ID, stripeClient, subscribedTools, usableKey, type Session } from "../lib/stripe.mts";

const mail = `<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>`;
const unconfirmed = (status: number) => page("Order not confirmed", `<h1>We couldn't confirm a completed payment</h1><p>If you just paid, wait a moment and refresh this page. Otherwise email ${mail} with your receipt and we'll sort it out.</p>`, status);

/** Sends the reservation through the site's contact form, so it arrives like any other enquiry. Never blocks the buyer. */
async function notify(r: Reservation, origin: string, store: OpeningsStore, onReserved?: (r: Reserver) => void) {
  try {
    if (!(await store.firstTime(r.id))) return;
    const m = r.metadata ?? {}, email = r.customer_details?.email ?? "";
    if (r.livemode && email) onReserved?.({ name: m.name ?? "", business: m.business ?? "", phone: m.phone ?? "", email, profile: m.profile ?? "", service: m.service ?? "" });
    const res = await fetch(`${origin}/`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({
      "form-name": "contact", name: m.name ?? "", phone: m.phone ?? "", email, town: m.profile ?? "",
      message: `${r.livemode ? "" : "TEST. "}Spot reserved: ${SERVICES[m.service]?.name ?? m.service}. Business: ${m.business}. Card saved in Stripe, nothing charged yet. See ${origin}/openings-admin/`,
    }) });
    if (!res.ok) console.error("[order-complete] form", res.status);
  } catch (e) { console.error("[order-complete] notify", (e as Error).message); }
}

export async function handle(req: Request, key: string | null, isProduction: boolean, store: OpeningsStore, onReserved?: (r: Reserver) => void): Promise<Response> {
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!SESSION_ID.test(id)) return unconfirmed(400);
  if (!key) return unconfirmed(503);
  let session: Session & Reservation;
  try { session = (await getSession(stripeClient(key), id)) as Session & Reservation; } catch (e) { console.error("[order-complete]", (e as Error).message); return unconfirmed(403); }

  if (isPaidKit(session, isProduction)) {
    return page("Your CRM Starter Kit", `<h1>Thanks, your CRM Starter Kit is ready</h1>
<p>Download it below and bookmark this page. The link works again any time.</p>
<a class="btn" href="/starter-kit-download/?session_id=${encodeURIComponent(id)}">Download the Starter Kit (.zip)</a>
<h2>Getting started</h2><ol><li>Unzip the file and put the folder somewhere easy to find.</li>
<li>Open the setup guide. It walks you through each account, then writes a prompt that has Claude set everything up and connect it.</li>
<li>Rather do it by hand? Follow <strong>SETUP.md</strong> in the folder.</li>
<li>Your license covers one business. See <strong>LICENSE</strong>.</li></ol>
<a class="btn" href="/starter-kit-setup/" target="_blank" rel="noopener">Open the setup guide</a>
<p class="small">Lost this page later? Email ${mail} from the address you paid with. Would you rather have us help set it up? It is $97 an hour. Email us first and we'll agree on the hours.</p>`);
  }

  if (isReservation(session) && (session.livemode || !isProduction)) {
    await notify(session, new URL(req.url).origin, store, onReserved);
    const s = SERVICES[session.metadata!.service];
    return page("Spot reserved", `<h1>Your spot is reserved</h1><p>Thanks. Your card is saved and <strong>nothing was charged today</strong>.</p>
${s ? `<div class="note"><strong>${esc(s.name)}</strong><br>${esc(s.price)}<br><br>${esc(s.charged)}</div>` : ""}
<h2>What happens next</h2><ol><li>We look at your Google profile and contact you to confirm we're a good fit.</li><li>Add us as a manager on your Google Business Profile, Google Analytics and Search Console. We'll send you the address to add.</li><li>We start the work.</li></ol>
<p class="small">Changed your mind? Email ${mail} and we'll remove your card.</p>`);
  }

  const tools = subscribedTools(session, isProduction);
  if (!tools.length) return unconfirmed(403);
  const steps = [
    tools.includes("crm") && `<li><strong>CRM:</strong> <a href="${CRM_URL}">create your login</a>.</li>`,
    (tools.includes("tracker") || tools.includes("audit")) && `<li><strong>Rank Tracker and SEO Audit:</strong> <a href="${RANK_LOGIN_URL}">sign in or create your login</a>.</li>`,
    tools.includes("pagebuilder") && `<li><strong>Page Builder:</strong> email ${mail} with your business name and we'll set up your site and login. After that, sign in at <a href="${PAGE_BUILDER_URL}">the Page Builder</a>.</li>`,
  ].filter(Boolean).join("");
  return page("Order complete", `<h1>Thanks, you're all set</h1><p>Use the <strong>same email you just ordered with</strong> for each login. That is how your plan is recognized.</p><ul>${steps}</ul><p class="small">Questions, changes or cancelling? Email ${mail}.</p>`);
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production", store = blobStore(isProduction);
  return handle(req, usableKey(Netlify.env.get("STRIPE_SECRET_KEY"), isProduction), isProduction, store,
    (r) => context.waitUntil(reservationMade(Netlify.env.get("CRM_RESERVED_FORM_ID"), r, store)));
};

export const config: Config = {
  path: ["/order-complete", "/order-complete/"],
  method: "GET",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
