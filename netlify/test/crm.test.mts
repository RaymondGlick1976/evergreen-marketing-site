import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { auditLead, handle as request } from "../functions/audit-request.mts";
import { contactLead } from "../functions/contact-to-crm.mts";
import type { AuditDb, AuditRequest } from "../lib/audit.mts";
import { sendLead, splitName } from "../lib/crm.mts";

const realFetch = globalThis.fetch, realError = console.error;
afterEach(() => { globalThis.fetch = realFetch; console.error = realError; });
const audit: AuditRequest = { is_test: false, business_name: "Joe's Plumbing", listing_name: "Joe's Plumbing LLC", place_id: "x", address: "1 Main St", town: "", website: "", phone: "", email: "joe@example.com", marketing_ok: false, ad: {}, visitor: "v" };

test("a contact message becomes a lead without marketing permission", () => {
  const l = contactLead({ name: "Pat Jones", email: "pat@example.com", phone: "555", town: "Palmer", service: "Growth", message: "Hello" })!;
  assert.deepEqual([l.name, l.city, l.marketingOk, l.details], ["Pat Jones", "Palmer", false, "Asked about: Growth\nTown: Palmer\nHello"]);
});
test("every form comes through, except a reservation's notice or no email", () => {
  const d = { name: "Pat", email: "pat@example.com", town: "Pat's Plumbing, Palmer" };
  assert.equal(contactLead({ ...d, message: "Spot reserved: Growth." }), null);
  assert.equal(contactLead({ ...d, message: "TEST. Spot reserved: Growth." }), null);
  assert.match(contactLead({ ...d, "form-name": "quote-request", timeline: "Next month" })!.details, /Hoping to start: Next month/);
  assert.equal(contactLead({ name: "Pat", message: "no email" }), null);
});
test("audit leads carry the ad they came from and the marketing choice", () => {
  assert.equal(auditLead({ ...audit, ad: { fbclid: "1" } }).source, "Facebook");
  assert.equal(auditLead({ ...audit, ad: { utm_source: "google" } }).source, "Google");
  assert.equal(auditLead(audit).source, "evergreenleadsmachine.com");
  assert.equal(auditLead({ ...audit, marketing_ok: true }).marketingOk, true);
});
test("a repeat audit request is passed on and marked as one", async () => {
  const seen: boolean[] = [];
  for (const result of ["saved", "duplicate"] as const) {
    const db: AuditDb = { submit: async () => result, lookupAllowed: async () => true };
    await request(new Request("https://x.test", { method: "POST", body: JSON.stringify({ business: "A", listing: "ABC", town: "Palmer", email: "a@b.co" }) }), db, { isTest: false, ip: "1", onRequest: (_r, repeat) => void seen.push(repeat) });
  }
  assert.deepEqual(seen, [false, true]);
  assert.match(auditLead(audit, true).details, /already had one/);
});
test("names always have two parts", () => {
  assert.deepEqual(splitName("Pat Lee Jones", "x"), ["Pat", "Lee Jones"]);
  assert.deepEqual(splitName("Acme", "Facebook"), ["Acme", "(Facebook)"]);
});
test("nothing is sent without a form id, and a CRM problem never throws", async () => {
  let body: any, calls = 0;
  globalThis.fetch = (async (_u: string, i: RequestInit) => { calls++; body = JSON.parse(String(i.body)); return new Response("{}", { status: calls > 1 ? 500 : 200 }); }) as typeof fetch;
  console.error = () => {};
  assert.equal(await sendLead(undefined, auditLead(audit)), null);
  assert.equal(calls, 0);
  assert.deepEqual(await sendLead("form", auditLead(audit)), { dealToken: undefined });
  assert.deepEqual([body.form_id, body.first_name, body.last_name, body.company, body.no_marketing], ["form", "Joe's", "Plumbing", "Joe's Plumbing", true]);
  assert.equal(await sendLead("form", auditLead(audit)), null);
});
