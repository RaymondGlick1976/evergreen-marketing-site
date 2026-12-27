// Runs after Netlify accepts a message from any form on the site (spam is already filtered out), including forms added later.
// Reservations are also sent through the contact form for their email, but reach the CRM from reservation-lead.mts.
import type { FormSubmittedEvent } from "@netlify/functions";
import { sendLead, type Lead } from "../lib/crm.mts";

/** Null when there is no email, or it is a reservation's notice. */
export function contactLead(d: Record<string, string>): Lead | null {
  const get = (k: string) => String(d[k] ?? "").trim();
  const message = get("message"), email = get("email");
  if (!email || /^(TEST\. )?Spot reserved:/.test(message)) return null;
  const service = get("service"), town = get("town"), timeline = get("timeline");
  return {
    name: get("name"), email, phone: get("phone"), source: "evergreenleadsmachine.com", marketingOk: false,
    city: town,
    details: [service && `Asked about: ${service}`, town && `Town: ${town}`, timeline && `Hoping to start: ${timeline}`, message].filter(Boolean).join("\n"),
  };
}

export default {
  async formSubmitted(event: FormSubmittedEvent) {
    const lead = contactLead(event.data);
    if (lead) await sendLead(Netlify.env.get("CRM_CONTACT_FORM_ID"), lead);
  },
};
