// Runs after Netlify accepts a contact form message (spam is already filtered out). Reservations arrive through the same form.
import type { FormSubmittedEvent } from "@netlify/functions";
import { sendLead, type Lead } from "../lib/crm.mts";

/** Null when it isn't a real lead: another form, no email, or a test reservation. */
export function contactLead(d: Record<string, string>): Lead | null {
  const get = (k: string) => String(d[k] ?? "").trim();
  const message = get("message"), email = get("email");
  if ((d["form-name"] && d["form-name"] !== "contact") || !email || message.startsWith("TEST. ")) return null;
  const service = get("service"), town = get("town");
  return {
    name: get("name"), email, phone: get("phone"), source: "evergreenleadsmachine.com", marketingOk: false,
    // Reservations put the Google Maps name here, which is too long to be a town
    city: message.startsWith("Spot reserved:") ? "" : town,
    details: [service && `Asked about: ${service}`, town && `Town or Google listing: ${town}`, message].filter(Boolean).join("\n"),
  };
}

export default {
  async formSubmitted(event: FormSubmittedEvent) {
    const lead = contactLead(event.data);
    if (lead) await sendLead(Netlify.env.get("CRM_CONTACT_FORM_ID"), lead);
  },
};
