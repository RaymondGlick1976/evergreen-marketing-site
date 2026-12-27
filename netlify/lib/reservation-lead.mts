// A reservation in the CRM: one deal, made when the form is filled in and moved to Signed Up when the card is saved.
import { createHash } from "node:crypto";
import { sendLead, type Lead } from "./crm.mts";
import type { OpeningsStore } from "./openings.mts";
import { SERVICES } from "./services.mts";

export type Reserver = { name: string; business: string; phone: string; email: string; profile: string; service: string };

/** The CRM accepts a deal's token for 48 hours; Stripe's page closes after 24. */
const TOKEN_LIFE = 47 * 3600_000, DOUBLE_CLICK = 60_000;
const keyOf = (r: Reserver) => createHash("sha256").update(`${r.email.toLowerCase()}|${r.service}`).digest("hex").slice(0, 32);

const lead = (r: Reserver, details: string, dealToken?: string): Lead => ({
  name: r.name, company: r.business, email: r.email, phone: r.phone, source: "evergreenleadsmachine.com", marketingOk: false, details, dealToken,
});
const what = (r: Reserver) => `${SERVICES[r.service]?.name ?? r.service}${SERVICES[r.service] ? ` (${SERVICES[r.service].price})` : ""}`;

/** Someone filled in the reserve form and is on their way to save a card. Trying again within two days adds no second deal. */
export async function reservationStarted(formId: string | undefined, r: Reserver, store: OpeningsStore, now = Date.now()): Promise<void> {
  if (!formId) return;
  try {
    const key = keyOf(r), old = await store.readDeal(key);
    if (old && now - old.at < TOKEN_LIFE) return;
    if (!(await store.firstTime(`${key}/${Math.floor(now / DOUBLE_CLICK)}`))) return;
    const saved = await sendLead(formId, lead(r, `Filled in the form to reserve ${what(r)}. Card not saved yet.\nBusiness: ${r.business}\nOn Google Maps: ${r.profile}`));
    if (saved?.dealToken) await store.writeDeal(key, { token: saved.dealToken, at: now });
  } catch (e) { console.error("[crm] reservation started", (e as Error).message); }
}

/** Their card is saved. Without an earlier deal to move, the CRM makes one. */
export async function reservationMade(formId: string | undefined, r: Reserver, store: OpeningsStore): Promise<void> {
  if (!formId) return;
  const old = await store.readDeal(keyOf(r)).catch(() => null);
  await sendLead(formId, lead(r, `Spot reserved: ${what(r)}. Card saved in Stripe, nothing charged yet.${old ? "" : `\nBusiness: ${r.business}\nOn Google Maps: ${r.profile}`}`, old?.token));
}
