// What the main site sells. Prices are charged from Stripe by lookup key; the
// amounts here are shown on the order page and must match, or checkout refuses.
export type Interval = "monthly" | "annual";
export type Tool = "crm" | "tracker" | "audit" | "pagebuilder";

export type Price = { lookupKey: string; cents: number };
export type Item = {
  slug: string;
  name: string;
  blurb: string;
  includes: string[];
  /** Tools a subscription unlocks; empty for one-time items. */
  tools: Tool[];
  /** Sold per client site, so buying again is normal. */
  perSite?: boolean;
  oneTime?: Price;
  monthly?: Price;
  annual?: Price;
};

export const TRIAL_DAYS = 7;
export const CRM_URL = "https://crm.evergreenleadsmachine.com";
export const PAGE_BUILDER_URL = "https://edit.evergreenleadsmachine.com";
export const RANK_LOGIN_URL = "https://rank.evergreenleadsmachine.com/login";
export const SUPPORT_EMAIL = "sales@evergreenleadsmachine.com";

export const ITEMS: Record<string, Item> = {
  "starter-kit": {
    slug: "starter-kit",
    name: "CRM Starter Kit",
    blurb: "The CRM as a downloadable folder. You set it up on your own hosting and keep it for life.",
    includes: ["Quotes, invoices and payments", "Pipeline, booking forms and scheduler", "Step-by-step setup guide", "Single-business license"],
    tools: [],
    oneTime: { lookupKey: "starter_kit_199", cents: 19900 },
  },
  crm: {
    slug: "crm",
    name: "CRM",
    blurb: "LedgerLine CRM, with AI employees included (bring your own Claude API key).",
    includes: ["Quotes, invoices and pipeline", "Booking and follow-up emails", "Customer portal"],
    tools: ["crm"],
    monthly: { lookupKey: "crm_monthly", cents: 2900 },
    annual: { lookupKey: "crm_annual", cents: 24000 },
  },
  "page-builder": {
    slug: "page-builder",
    name: "Page Builder",
    blurb: "Your own site from a template, edited with the block page builder. Priced per client site.",
    includes: ["Pick a template and make it yours", "Edit with the block page builder", "Choose the number of sites at checkout"],
    tools: ["pagebuilder"],
    perSite: true,
    monthly: { lookupKey: "pagebuilder_monthly", cents: 1900 },
    annual: { lookupKey: "pagebuilder_annual", cents: 18000 },
  },
  bundle: {
    slug: "bundle",
    name: "The Evergreen Bundle",
    blurb: "CRM, Rank Tracker, SEO Audit and one Page Builder site.",
    includes: ["CRM with AI employees", "Rank Tracker", "SEO Audit", "1 Page Builder site"],
    tools: ["crm", "tracker", "audit", "pagebuilder"],
    monthly: { lookupKey: "bundle_monthly", cents: 5900 },
    annual: { lookupKey: "bundle_annual", cents: 58800 },
  },
};

/** Tools granted by a Stripe price lookup key, including plans sold on the rank tracker site. */
export function toolsForLookupKey(key: string | null | undefined): Tool[] {
  const product = /^(crm|tracker|audit|pagebuilder|bundle)_(monthly|annual)$/.exec(key ?? "")?.[1];
  if (!product) return [];
  return product === "bundle" ? ["crm", "tracker", "audit", "pagebuilder"] : [product as Tool];
}

/** Every Starter Kit price that earns the download, and the least it was ever sold for. */
export const KIT_MINIMUM_CENTS: Record<string, number> = {
  starter_kit_199: 19900,
  starter_kit: 9900,
  starter_kit_call: 19900,
};

export const usd = (cents: number) => "$" + (cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
