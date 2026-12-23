// Self-serve tools and the CRM Starter Kit are no longer sold here (Dec 2026).
// What is left lets people who already bought them keep their downloads and sign-in links.
export type Tool = "crm" | "tracker" | "audit" | "pagebuilder";

export const CRM_URL = "https://crm.evergreenleadsmachine.com";
export const PAGE_BUILDER_URL = "https://edit.evergreenleadsmachine.com";
export const RANK_LOGIN_URL = "https://rank.evergreenleadsmachine.com/login";
export const SUPPORT_EMAIL = "sales@evergreenleadsmachine.com";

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
