// /buy/<item>/ : a short order page, then Stripe Checkout.
import type { Config, Context } from "@netlify/functions";
import { ITEMS, RANK_LOGIN_URL, SUPPORT_EMAIL, TRIAL_DAYS, usd, type Interval, type Item } from "../lib/catalog.mts";
import { esc, page } from "../lib/page.mts";
import { accountFor, priceId, stripeClient, usableKey } from "../lib/stripe.mts";

type Form = { email?: string; interval?: Interval; error?: string };

export function orderPage(item: Item, f: Form = {}, status = 200): Response {
  const annual = f.interval === "annual";
  const price = item.oneTime
    ? `<p class="price">${usd(item.oneTime.cents)} <span>one time</span></p>`
    : `<fieldset><legend>How would you like to pay?</legend>
<label class="opt"><input type="radio" name="interval" value="monthly"${annual ? "" : " checked"}> ${usd(item.monthly!.cents)} a month${item.perSite ? " per site" : ""}</label>
<label class="opt"><input type="radio" name="interval" value="annual"${annual ? " checked" : ""}> ${usd(item.annual!.cents)} a year${item.perSite ? " per site" : ""} (${usd(item.annual!.cents / 12)} a month)</label></fieldset>`;
  const terms = item.oneTime
    ? "You pay on Stripe's secure page, then download the kit right away."
    : `New customers get ${TRIAL_DAYS} days free. A card is required, and the plan you pick is charged when the trial ends, then renews until you cancel.`;
  return page(`Order ${item.name}`, `<h1>${esc(item.name)}</h1><p>${esc(item.blurb)}</p>
<ul>${item.includes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
<form method="post" action="/buy/${item.slug}/">
${price}
${f.error ? `<div class="err" role="alert">${f.error}</div>` : ""}
<p><label>Your email<input type="email" name="email" required autocomplete="email" maxlength="254" value="${esc(f.email ?? "")}"></label></p>
<p class="small">Use the email you want to sign in with. Your purchase is tied to it.</p>
<button class="btn" type="submit">Continue to payment</button></form>
<p class="small">${terms}</p><p class="small"><a href="/tools/#pricing">Back to all tools</a></p>`, status);
}

const unavailable = () => page("Checkout unavailable", `<h1>Checkout isn't available right now</h1><p>Nothing was charged. Please try again shortly, or email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> and we'll help you order.</p>`, 503);

export async function handle(req: Request, slug: string, key: string | null): Promise<Response> {
  const item = Object.hasOwn(ITEMS, slug) ? ITEMS[slug] : undefined;
  if (!item) return page("Not found", `<h1>We couldn't find that item</h1><p><a href="/tools/#pricing">See all tools and prices</a></p>`, 404);
  if (!key) return unavailable();
  const url = new URL(req.url);
  if (req.method !== "POST") return orderPage(item, { interval: url.searchParams.get("billing") === "annual" ? "annual" : "monthly" });

  const form = await req.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const interval: Interval = form.get("interval") === "annual" ? "annual" : "monthly";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return orderPage(item, { email, interval, error: "Please enter a valid email address." }, 400);

  const stripe = stripeClient(key);
  try {
    const params: Record<string, string> = {
      "line_items[0][quantity]": "1",
      // Fixed at checkout, so access always matches the email typed here.
      customer_email: email,
      "automatic_tax[enabled]": "false",
      "managed_payments[enabled]": "false",
      success_url: `${url.origin}/order-complete/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${url.origin}/buy/${item.slug}/${interval === "annual" && !item.oneTime ? "?billing=annual" : ""}`,
    };
    if (item.oneTime) {
      params.mode = "payment";
      // No extra customer record: a second one could hide a subscriber's plan from the other tools.
      params.customer_creation = "if_required";
      params["line_items[0][price]"] = await priceId(stripe, item.oneTime);
    } else {
      const account = await accountFor(stripe, email);
      if (!item.perSite && item.tools.some((t) => t !== "pagebuilder" && account.tools.has(t))) {
        return orderPage(item, { email, interval, error: `This email already has a plan that includes part of this. So you aren't billed twice, <a href="${RANK_LOGIN_URL}">sign in to manage your plan</a> or email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> and we'll switch it for you.` }, 409);
      }
      params.mode = "subscription";
      params.payment_method_collection = "always";
      params["line_items[0][price]"] = await priceId(stripe, item[interval]!);
      if (item.perSite) {
        params["line_items[0][adjustable_quantity][enabled]"] = "true";
        params["line_items[0][adjustable_quantity][minimum]"] = "1";
        params["line_items[0][adjustable_quantity][maximum]"] = "50";
      }
      if (!account.hadSubscription) {
        params["subscription_data[trial_period_days]"] = String(TRIAL_DAYS);
        params["subscription_data[trial_settings][end_behavior][missing_payment_method]"] = "cancel";
      }
    }
    const session = await stripe<{ url: string }>("POST", "checkout/sessions", params);
    return new Response(null, { status: 303, headers: { Location: session.url, "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[buy]", slug, (e as Error).message);
    return unavailable();
  }
}

export default async (req: Request, context: Context) =>
  handle(req, context.params.item, usableKey(Netlify.env.get("STRIPE_SECRET_KEY"), context.deploy.context === "production"));

export const config: Config = {
  path: ["/buy/:item", "/buy/:item/"],
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
