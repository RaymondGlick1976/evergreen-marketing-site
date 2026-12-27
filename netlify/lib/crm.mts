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
};

/** The CRM needs a first and a last name. A single word gets the source as its second part. */
export function splitName(name: string, source: string): [string, string] {
  const [first = "", ...rest] = name.trim().split(/\s+/);
  return [first.slice(0, 100) || "Website", rest.join(" ").slice(0, 100) || `(${source})`];
}

/** formId is the CRM booking form the lead belongs to. Without one (previews), nothing is sent. */
export async function sendLead(formId: string | undefined, lead: Lead): Promise<boolean> {
  if (!formId) return false;
  try {
    const [first_name, last_name] = splitName(lead.name, lead.source);
    const res = await fetch(CRM_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        form_id: formId, first_name, last_name, email: lead.email, company: lead.company || undefined, phone: lead.phone?.slice(0, 50) || undefined,
        city: lead.city?.slice(0, 100) || undefined, service_details: lead.details, how_heard: lead.source, no_marketing: !lead.marketingOk,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`${res.status}`);
    return true;
  } catch (e) {
    console.error("[crm] lead not copied:", (e as Error).message);
    return false;
  }
}
