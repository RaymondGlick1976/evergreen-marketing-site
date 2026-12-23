import { KIT_MINIMUM_CENTS, toolsForLookupKey, type Tool } from "./catalog.mts";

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
