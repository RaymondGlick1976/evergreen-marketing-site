// Remembers the last ad this visitor clicked (90 days, in their own browser) so a form or order
// can tell the CRM which ad it came from. The CRM decides what counts as Google Ads or Facebook Ads.
const KEY = "ad_click";
const DAYS = 90;
const PARAMS = ["gclid", "gbraid", "wbraid", "fbclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

export type AdClick = Record<string, string>;

let thisVisit: AdClick | null = null;

/** Call once per page load, before anything asks for the click. */
export function rememberAdClick() {
  const q = new URLSearchParams(window.location.search);
  const found: AdClick = {};
  for (const k of PARAMS) {
    const v = q.get(k);
    if (v) found[k] = v.slice(0, 300);
  }
  // A visit from a plain link never replaces a remembered ad click
  if (!(found.gclid || found.gbraid || found.wbraid || found.utm_medium)) return;
  found.landing_page = window.location.pathname;
  found.clicked_at = new Date().toISOString();
  thisVisit = found;
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Storage blocked: it still works until the visitor leaves this page
  }
}

export function getAdClick(): AdClick | null {
  if (thisVisit) return thisVisit;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null") as AdClick | null;
    if (saved && Date.now() - new Date(saved.clicked_at).getTime() < DAYS * 86400000) return saved;
  } catch {
    // ignore
  }
  return null;
}
