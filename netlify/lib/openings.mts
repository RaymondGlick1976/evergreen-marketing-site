// How many new customers can reserve a spot. Raymond sets the number at /openings-admin/;
// finished reservations made since then are counted from Stripe, so nothing can drift.
import { getStore } from "@netlify/blobs";
import type { Stripe } from "./stripe.mts";

export type Openings = { spots: number; since: number };
export type Reservation = { id: string; created: number; customer?: string | null; livemode?: boolean; mode?: string; status?: string; metadata?: Record<string, string> | null; customer_details?: { email?: string | null } | null };

export type SavedDeal = { token: string; at: number };

export interface OpeningsStore {
  read(): Promise<Openings | null>;
  write(o: Openings): Promise<void>;
  /** True only the first time a reservation is seen, so its email goes out once. */
  firstTime(sessionId: string): Promise<boolean>;
  /** The CRM deal made when someone filled in the reserve form, so saving their card moves that deal. */
  readDeal(key: string): Promise<SavedDeal | null>;
  writeDeal(key: string, d: SavedDeal): Promise<void>;
}

/** Previews get their own store, so testing never touches the real number. */
export function blobStore(isProduction: boolean): OpeningsStore {
  const store = getStore({ name: isProduction ? "openings" : "openings-preview", consistency: "strong" });
  return {
    read: async () => (await store.get("setting", { type: "json" })) as Openings | null,
    write: async (o) => { await store.setJSON("setting", o); },
    firstTime: async (id) => (await store.set(`seen/${id}`, new Date().toISOString(), { onlyIfNew: true })).modified,
    readDeal: async (key) => (await store.get(`deal/${key}`, { type: "json" })) as SavedDeal | null,
    writeDeal: async (key, d) => { await store.setJSON(`deal/${key}`, d); },
  };
}

export const isReservation = (s: Reservation) => s.mode === "setup" && s.status === "complete" && s.metadata?.kind === "reservation";

export async function reservationsSince(stripe: Stripe, since: number): Promise<Reservation[]> {
  const found: Reservation[] = [];
  let after: string | undefined;
  for (let page = 0; page < 20; page++) {
    const list = await stripe<{ data: Reservation[]; has_more: boolean }>("GET", "checkout/sessions", { status: "complete", limit: "100", "created[gte]": String(since), ...(after ? { starting_after: after } : {}) });
    found.push(...list.data.filter(isReservation));
    if (!list.has_more || !list.data.length) return found;
    after = list.data.at(-1)!.id;
  }
  throw new Error("Too many checkout sessions to count; set the number of spots again");
}

/** Spots left. Until a number has been set, there are none: buyers see the waiting list. */
export async function spotsLeft(stripe: Stripe, store: OpeningsStore): Promise<number> {
  const o = await store.read();
  if (!o || o.spots <= 0) return 0;
  return Math.max(0, o.spots - (await reservationsSince(stripe, o.since)).length);
}
