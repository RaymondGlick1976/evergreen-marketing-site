// /reserve/<service>/ : reserve a spot. Saves a card with Stripe; charges nothing.
import type { Config, Context } from "@netlify/functions";
import { SUPPORT_EMAIL } from "../lib/catalog.mts";
import { blobStore, spotsLeft, type OpeningsStore } from "../lib/openings.mts";
import { esc, page } from "../lib/page.mts";
import { reservationStarted, type Reserver } from "../lib/reservation-lead.mts";
import { SERVICES, type Service } from "../lib/services.mts";
import { stripeClient, usableKey } from "../lib/stripe.mts";

type Form = Record<"name" | "business" | "phone" | "email" | "profile", string> & { error?: string };
const EMPTY: Form = { name: "", business: "", phone: "", email: "", profile: "" };
const mail = `<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>`;

const field = (label: string, name: keyof typeof EMPTY, f: Form, attrs: string) => `<p><label>${label}<input name="${name}" required value="${esc(f[name] ?? "")}" ${attrs}></label></p>`;

function form(s: Service, f: Form = EMPTY, status = 200): Response {
  return page(`Reserve ${s.name}`, `<h1>${esc(s.name)}</h1><p>${esc(s.blurb)}</p>
<p><strong>${esc(s.price)}</strong></p>
<div class="note"><strong>$0 today.</strong> You save a card to hold your spot. ${esc(s.charged)}</div>
<form method="post" action="/reserve/${s.slug}/">
${f.error ? `<div class="err" role="alert">${esc(f.error)}</div>` : ""}
${field("Your name", "name", f, 'autocomplete="name" maxlength="120"')}
${field("Business name", "business", f, 'autocomplete="organization" maxlength="120"')}
${field("Phone", "phone", f, 'type="tel" autocomplete="tel" maxlength="40"')}
${field("Email", "email", f, 'type="email" autocomplete="email" maxlength="254"')}
${field("Business name and town, exactly as on Google Maps", "profile", f, 'maxlength="300"')}
<label class="check"><input type="checkbox" name="verified" value="yes" required><span>${esc(s.needs ?? "My business has a Google Business Profile that is set up and verified.")}</span></label>
<label class="check"><input type="checkbox" name="agree" value="yes" required><span>I agree that my saved card is charged as described above.</span></label>
<p style="display:none" aria-hidden="true"><label>Leave this empty<input name="company_fax" tabindex="-1" autocomplete="off"></label></p>
<button class="btn" type="submit">Reserve my spot, $0 today</button></form>
<p class="small">We check that we are a good fit before starting. If we are not, your card is never charged. ${esc(s.terms ?? "No contracts.")} <a href="/pricing/">Back to pricing</a></p>`, status);
}

const full = (s: Service) => page("Join the waiting list", `<h1>We're full right now</h1><p>We take a limited number of customers so the work gets done properly, and every spot is taken at the moment.</p><p>Join the waiting list and we'll contact you when a place opens. Mention <strong>${esc(s.name)}</strong> in your message.</p><a class="btn" href="/pricing/#quote">Join the waiting list</a>`);
const unavailable = () => page("Not available", `<h1>Reservations aren't available right now</h1><p>Nothing was charged. Please try again shortly, or email ${mail}.</p>`, 503);

export async function handle(req: Request, slug: string, key: string | null, store: OpeningsStore, onStarted?: (r: Reserver) => void): Promise<Response> {
  const s = Object.hasOwn(SERVICES, slug) ? SERVICES[slug] : undefined;
  if (!s) return page("Not found", `<h1>We couldn't find that service</h1><p><a href="/pricing/">See all prices</a></p>`, 404);
  if (s.retired) return new Response(null, { status: 302, headers: { Location: "/pricing/", "Cache-Control": "no-store" } });
  if (!key) return unavailable();
  const stripe = stripeClient(key);
  try {
    // Checked again on submit, so a spot taken while the form was open is not sold twice.
    if ((await spotsLeft(stripe, store)) < 1) return full(s);
    if (req.method !== "POST") return form(s);

    const data = await req.formData();
    const get = (k: string, max: number) => String(data.get(k) ?? "").trim().slice(0, max);
    const f: Form = { name: get("name", 120), business: get("business", 120), phone: get("phone", 40), email: get("email", 255).toLowerCase(), profile: get("profile", 300) };
    const bad = (error: string) => form(s, { ...f, error }, 400);
    if (!f.name || !f.business || !f.phone || !f.profile) return bad("Please fill in every box.");
    if (f.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return bad("Please enter a valid email address.");
    if (data.get("verified") !== "yes") return bad(s.needs ? "You need every account on the list before we can start." : "You need a verified Google Business Profile before we can start.");
    if (data.get("agree") !== "yes") return bad("Please agree to how your card is charged.");

    // Only bots fill in the hidden box.
    if (!data.get("company_fax")) onStarted?.({ name: f.name, business: f.business, phone: f.phone, email: f.email, profile: f.profile, service: s.slug });

    const meta = { kind: "reservation", service: s.slug, name: f.name, business: f.business, phone: f.phone, profile: f.profile, terms: `${s.price}. ${s.charged}`.slice(0, 490) };
    const origin = new URL(req.url).origin;
    const params: Record<string, string> = {
      mode: "setup",
      // On by default in the Stripe account, but Stripe refuses it when a page only saves a card.
      "managed_payments[enabled]": "false",
      currency: "usd",
      "payment_method_types[0]": "card",
      customer_creation: "always",
      customer_email: f.email,
      "custom_text[submit][message]": `$0 today. This saves your card to hold your spot for ${s.name}.`,
      success_url: `${origin}/order-complete/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/reserve/${s.slug}/`,
    };
    for (const [k, v] of Object.entries(meta)) { params[`metadata[${k}]`] = v; params[`setup_intent_data[metadata][${k}]`] = v; }
    const session = await stripe<{ url: string }>("POST", "checkout/sessions", params);
    return new Response(null, { status: 303, headers: { Location: session.url, "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[reserve]", slug, (e as Error).message);
    return unavailable();
  }
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production", store = blobStore(isProduction);
  return handle(req, context.params.service, usableKey(Netlify.env.get("STRIPE_SECRET_KEY"), isProduction), store,
    (r) => context.waitUntil(reservationStarted(Netlify.env.get("CRM_RESERVE_FORM_ID"), r, store)));
};

export const config: Config = {
  path: ["/reserve/:service", "/reserve/:service/"],
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
