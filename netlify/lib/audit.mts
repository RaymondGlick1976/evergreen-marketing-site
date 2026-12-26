// Free audit form: saves requests in Supabase (Local Rank Tracker project) and finds Google listings through DataForSEO.
const DB = "https://tfkhgwdjopmfnemmmvsh.supabase.co/rest/v1/rpc";
// Safe to publish: on its own it can't read or write any request. AUDIT_DB_KEY is the private part.
const PUBLISHABLE = "sb_publishable_RrmHIOQIqCgkF7P7QqF6KA_ryxaBjRQ";

export type Listing = { placeId: string; name: string; address: string; website: string; phone: string };
export type AuditRequest = {
  is_test: boolean; business_name: string; listing_name: string; place_id: string; address: string; town: string;
  website: string; phone: string; email: string; marketing_ok: boolean; ad: Record<string, string>; visitor: string;
};
/** A saved request, plus the settings the task needs. */
export type AuditRow = Omit<AuditRequest, "visitor"> & {
  id: string; status: string; score: number | null; pdf_path: string | null; attempts: number; auto_send: boolean; review_email: string | null; postal_address: string | null;
};
export type AuditAction = "claim" | "data" | "finish" | "fail" | "get" | "sending" | "sent" | "unsent" | "decline";
export interface TaskDb {
  /** Null when there is no such request in the right state. */
  task(action: AuditAction, p?: object): Promise<AuditRow | null>;
}
export interface AuditDb {
  submit(r: AuditRequest): Promise<"saved" | "duplicate">;
  lookupAllowed(): Promise<boolean>;
}

export function auditDb(key: string, isTest = true): AuditDb & TaskDb {
  const rpc = async (name: string, body: object) => {
    const res = await fetch(`${DB}/${name}`, {
      method: "POST",
      headers: { apikey: PUBLISHABLE, "Content-Type": "application/json" },
      body: JSON.stringify({ p_key: key, ...body }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    return res.json();
  };
  return {
    task: async (action, p = {}) => rpc("free_audit_task", { p_test: isTest, p_action: action, p }),
    submit: async (r) => {
      const result = await rpc("free_audit_submit", { p: r });
      if (result !== "saved" && result !== "duplicate") throw new Error("free_audit_submit: unexpected answer");
      return result;
    },
    lookupAllowed: async () => (await rpc("free_audit_lookup_ok", {})) === true,
  };
}

/** Google Maps listings matching a typed name (and town). */
export async function findListings(query: string, login: string, password: string): Promise<Listing[]> {
  const res = await fetch("https://api.dataforseo.com/v3/serp/google/maps/live/advanced", {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}`, "Content-Type": "application/json" },
    body: JSON.stringify([{ keyword: query, location_name: "United States", language_code: "en", depth: 20 }]),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`DataForSEO: ${res.status}`);
  const task = (await res.json()).tasks?.[0];
  // 40102 = Google had no results
  if (task?.status_code === 40102) return [];
  if (task?.status_code !== 20000) throw new Error(`DataForSEO: ${task?.status_code} ${task?.status_message}`);
  const items: any[] = task.result?.[0]?.items ?? [];
  return items
    .filter((i) => i.type === "maps_search" && i.place_id && i.title)
    .slice(0, 5)
    .map((i) => ({ placeId: i.place_id, name: i.title, address: i.address ?? "", website: i.url ?? "", phone: i.phone ?? "" }));
}

/** The mailbox audits are sent from (Hostinger). */
export const MAILBOX = { host: "smtp.hostinger.com", port: 465, secure: true, user: "sales@evergreenleadsmachine.com" };

/** Free call that only succeeds with a working DataForSEO API login. */
export async function dataForSeoCheck(login: string, password: string): Promise<string> {
  const res = await fetch("https://api.dataforseo.com/v3/appendix/user_data", {
    headers: { Authorization: `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}` },
    signal: AbortSignal.timeout(10000),
  });
  const body: any = await res.json().catch(() => ({}));
  const code = body.tasks?.[0]?.status_code ?? body.status_code;
  if (!res.ok || code !== 20000) return `failed: ${res.status} ${code ?? ""}`.trim();
  const balance = body.tasks[0].result?.[0]?.money?.balance;
  return typeof balance === "number" && balance <= 0 ? "signs in, but has no credit" : "works";
}
