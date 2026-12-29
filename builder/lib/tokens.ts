import { fullAddress, type SiteSettings } from "./site-types.ts";

/**
 * Placeholders that page and block text can use instead of typing business details:
 *   {phone}  {email}  {address}  {hours}  {business}
 * They are filled from Site settings when the page renders, so changing a detail in
 * Settings updates every page. Example: "Call {phone}" or a link "tel:{phone}".
 */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function tokenValues(site: SiteSettings): Record<string, string> {
  const b = site.business;
  return { phone: b.phone, email: b.email, address: fullAddress(b), hours: b.hours, business: b.name };
}

/** Replaces {token}s in a string. Unknown or empty tokens are left as they are so mistakes stay visible. */
export function fillTokens(text: string, values: Record<string, string>, html = false): string {
  if (!text.includes("{")) return text;
  return text.replace(/\{(phone|email|address|hours|business)\}/g, (m, k: string) => {
    const v = values[k];
    if (!v) return m;
    return html ? esc(v) : v;
  });
}

const isPlain = (o: unknown): o is Record<string, unknown> =>
  !!o && typeof o === "object" && Object.getPrototypeOf(o) === Object.prototype && !("$$typeof" in o);

/**
 * Fills tokens in every string inside a value (arrays and plain objects too). Strings under a
 * "content" key are treated as rich-text HTML and escaped. React elements and Puck's `puck` prop are left alone.
 */
export function fillDeep<T>(value: T, values: Record<string, string>, key = ""): T {
  if (typeof value === "string") return fillTokens(value, values, key === "content") as T;
  if (Array.isArray(value)) return value.map((v) => fillDeep(v, values)) as T;
  if (isPlain(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = k === "puck" ? v : fillDeep(v, values, k);
    return out as T;
  }
  return value;
}
