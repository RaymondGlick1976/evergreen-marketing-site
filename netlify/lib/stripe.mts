import { KIT_MINIMUM_CENTS, toolsForLookupKey, type Price, type Tool } from "./catalog.mts";

export type Stripe = <T>(method: "GET" | "POST", path: string, params?: Record<string, string>) => Promise<T>;

export const isLiveKey = (key: string) => /^(sk|rk)_live_/.test(key);

/**
 * The key to use, or null when nothing may be sold. The public site only ever sells
 * with a live key: with a test key, a fake card would unlock paid downloads.
 * Deploy previews may use a test key.
 */
export function usableKey(key: string | undefined, isProduction: boolean): string | null {
  if (!key) return null;
  return isProduction && !isLiveKey(key) ? null : key;
}

export function stripeClient(key: string): Stripe {
  return async <T,>(method: "GET" | "POST", path: string, params: Record<string, string> = {}) => {
    const body = new URLSearchParams(params).toString();
    const res = await fetch(`https://api.stripe.com/v1/${path}${method === "GET" && body ? `?${body}` : ""}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2025-08-27.basil" },
      ...(method === "POST" ? { body } : {}),
    });
    const json = (await res.json()) as T & { error?: { message?: string } };
    if (!res.ok) throw new Error(`Stripe ${path.split("/")[0]} ${res.status}: ${json.error?.message ?? "unknown error"}`);
    return json;
  };
}

/** Finds the active price and refuses if Stripe would charge something other than what the page shows. */
export async function priceId(stripe: Stripe, price: Price): Promise<string> {
  const list = await stripe<{ data: { id: string; unit_amount: number | null; currency: string }[] }>("GET", "prices", { "lookup_keys[]": price.lookupKey, active: "true", limit: "1" });
  const found = list.data[0];
  if (!found) throw new Error(`No active Stripe price has the lookup key ${price.lookupKey}`);
  if (found.unit_amount !== price.cents || found.currency !== "usd") throw new Error(`Stripe price ${price.lookupKey} is ${found.unit_amount} ${found.currency}, expected ${price.cents} usd`);
  return found.id;
}

type Sub = { status: string; items: { data: { price: { lookup_key?: string | null } }[] } };
export type Account = { hadSubscription: boolean; tools: Set<Tool> };

/** What this email already pays for, across every Stripe customer record that shares it. */
export async function accountFor(stripe: Stripe, email: string): Promise<Account> {
  const customers = await stripe<{ data: { id: string }[] }>("GET", "customers", { email, limit: "100" });
  const lists = await Promise.all(customers.data.map((c) => stripe<{ data: Sub[] }>("GET", "subscriptions", { customer: c.id, status: "all", limit: "100" })));
  const subs = lists.flatMap((l) => l.data);
  const tools = new Set<Tool>();
  for (const s of subs) {
    // past_due still belongs to the customer; selling a second plan would double-bill them.
    if (!["active", "trialing", "past_due"].includes(s.status)) continue;
    for (const i of s.items.data) for (const t of toolsForLookupKey(i.price.lookup_key)) tools.add(t);
  }
  return { hadSubscription: subs.length > 0, tools };
}

export type Session = {
  id: string;
  livemode?: boolean;
  mode?: string;
  status?: string;
  payment_status?: string;
  currency?: string | null;
  amount_total?: number | null;
  line_items?: { data: { price?: { lookup_key?: string | null } | null; quantity?: number | null }[] };
};

export const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

export const getSession = (stripe: Stripe, id: string) => stripe<Session>("GET", `checkout/sessions/${id}`, { "expand[]": "line_items" });

/** Paid in full, in US dollars, for exactly one Starter Kit. */
export function isPaidKit(s: Session, isProduction: boolean): boolean {
  if (isProduction && s.livemode !== true) return false;
  if (s.mode !== "payment" || s.status !== "complete" || s.payment_status !== "paid") return false;
  if ((s.currency ?? "").toLowerCase() !== "usd") return false;
  const items = s.line_items?.data ?? [];
  if (items.length !== 1 || items[0].quantity !== 1) return false;
  const key = items[0].price?.lookup_key ?? "";
  return Object.hasOwn(KIT_MINIMUM_CENTS, key) && (s.amount_total ?? 0) >= KIT_MINIMUM_CENTS[key];
}

/** Tools bought in a finished subscription checkout (paid, or in its free trial). */
export function subscribedTools(s: Session, isProduction: boolean): Tool[] {
  if (isProduction && s.livemode !== true) return [];
  if (s.mode !== "subscription" || s.status !== "complete" || s.payment_status === "unpaid") return [];
  return (s.line_items?.data ?? []).flatMap((i) => toolsForLookupKey(i.price?.lookup_key));
}
