// Copies website leads into the Evergreen account of the CRM (a customer, plus a deal in the pipeline).
// Whatever the visitor sent is already saved elsewhere, so a CRM problem is logged and never shown to them.
const CRM_API = "https://crm.evergreenleadsmachine.com/api/booking-submit";

export type Lead = {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  city?: string;
  /** What they asked for. Shown on the deal. */
  details: string;
  /** Lead source in the CRM */
  source: string;
  /** False keeps them out of the CRM's campaigns and sequences until they agree to them. */
  marketingOk: boolean;
  /** From an earlier step of the same form: moves that deal on instead of adding another. */
  dealToken?: string;
};

/** The CRM needs a first and a last name. A single word gets the source as its second part. */
export function splitName(name: string, source: string): [string, string] {
  const [first = "", ...rest] = name.trim().split(/\s+/);
  return [first.slice(0, 100) || "Website", rest.join(" ").slice(0, 100) || `(${source})`];
}

/**
 * formId is the CRM booking form the lead belongs to. Without one (previews), nothing is sent.
 * Returns null when nothing was saved, otherwise the token a later step can move the deal with.
 */
export async function sendLead(formId: string | undefined, lead: Lead): Promise<{ dealToken?: string } | null> {
  if (!formId) return null;
  try {
    const [first_name, last_name] = splitName(lead.name, lead.source);
    const res = await fetch(CRM_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        form_id: formId, first_name, last_name, email: lead.email, company: lead.company || undefined, phone: lead.phone?.slice(0, 50) || undefined,
        city: lead.city?.slice(0, 100) || undefined, service_details: lead.details, how_heard: lead.source, no_marketing: !lead.marketingOk, deal_token: lead.dealToken,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`${res.status}`);
    return { dealToken: ((await res.json()) as { deal_token?: string }).deal_token };
  } catch (e) {
    console.error("[crm] lead not copied:", (e as Error).message);
    return null;
  }
}
