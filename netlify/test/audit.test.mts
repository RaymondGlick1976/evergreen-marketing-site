import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { handle as listing } from "../functions/audit-listing.mts";
import { cleanWebsite, handle as request } from "../functions/audit-request.mts";
import { findListings, type AuditDb, type AuditRequest } from "../lib/audit.mts";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const db = (o: { result?: "saved" | "duplicate"; allowed?: boolean; fail?: boolean } = {}): AuditDb & { rows: AuditRequest[] } => ({
  rows: [],
  async submit(r) { if (o.fail) throw new Error("down"); this.rows.push(r); return o.result ?? "saved"; },
  async lookupAllowed() { return o.allowed ?? true; },
});
const good = { business: "Joe's Plumbing", listing: "Joe's Plumbing LLC", placeId: "ChIJabcdefghij", email: "Joe@Example.com", marketing: false };
const post = (body: unknown) => new Request("https://x.test/api/audit-request", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const opts = { isTest: false, ip: "1.2.3.4" };

test("a good request is saved, with only known ad details", async () => {
  const d = db();
  const r = await request(post({ ...good, ad: { fbclid: "abc", evil: "x" } }), d, opts);
  assert.equal(r.status, 200);
  assert.deepEqual(d.rows[0].ad, { fbclid: "abc" });
  assert.equal(d.rows[0].email, "joe@example.com");
  assert.equal(d.rows[0].marketing_ok, false);
  assert.ok(!JSON.stringify(d.rows[0]).includes("1.2.3.4"));
});
test("marketing is only on when the box was really ticked", async () => {
  const d = db();
  await request(post({ ...good, marketing: "yes" }), d, opts);
  await request(post({ ...good, marketing: true }), d, opts);
  assert.deepEqual(d.rows.map((x) => x.marketing_ok), [false, true]);
});
test("a second request for the same business is refused", async () => {
  const r = await request(post(good), db({ result: "duplicate" }), opts);
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { result: "duplicate" });
});
test("missing details are refused and nothing is saved", async () => {
  const d = db();
  for (const body of ["{", "null", { ...good, business: " " }, { ...good, listing: "" }, { ...good, email: "joe" }, { ...good, placeId: "" }, { ...good, placeId: "", town: "Palmer", website: "not a site" }])
    assert.equal((await request(post(body), d, opts)).status, 400);
  assert.equal(d.rows.length, 0);
});
test("without a Google listing, town is enough and a website is optional", async () => {
  const d = db();
  assert.equal((await request(post({ ...good, placeId: "", town: "Palmer, MA", website: "example.com" }), d, opts)).status, 200);
  assert.equal((await request(post({ ...good, placeId: "", town: "Palmer, MA" }), d, opts)).status, 200);
  assert.deepEqual(d.rows.map((x) => x.website), ["https://example.com/", ""]);
});
test("bots that fill the hidden box are told it worked, but nothing is saved", async () => {
  const d = db();
  assert.equal((await request(post({ ...good, company_fax: "1" }), d, opts)).status, 200);
  assert.equal(d.rows.length, 0);
});
test("a database problem is reported, not hidden", async () => {
  assert.equal((await request(post(good), db({ fail: true }), opts)).status, 503);
  assert.equal((await request(post(good), null, opts)).status, 503);
});
test("website addresses are tidied and unsafe ones dropped", () => {
  assert.equal(cleanWebsite("Example.com"), "https://example.com/");
  for (const bad of ["javascript:alert(1)", "http://localhost", "http://127.0.0.1", "https://a:b@example.com", "hello there"]) assert.equal(cleanWebsite(bad), "");
});
test("listing search: needs a name, respects the daily limit, falls back when it fails", async () => {
  const at = (q: string) => new Request(`https://x.test/api/audit-listing?q=${encodeURIComponent(q)}`);
  const found = [{ placeId: "p", name: "n", address: "a", website: "", phone: "" }];
  assert.equal((await listing(at("ab"), db(), async () => found)).status, 400);
  assert.deepEqual(await (await listing(at("joes"), db(), async () => found)).json(), { listings: found });
  assert.equal((await listing(at("joes"), db({ allowed: false }), async () => assert.fail())).status, 503);
  assert.equal((await listing(at("joes"), db(), null)).status, 503);
  assert.equal((await listing(at("joes"), db(), async () => { throw new Error("x"); })).status, 503);
});
test("Google results are read from the data source", async () => {
  const answer = (task: object) => { globalThis.fetch = (async () => Response.json({ tasks: [task] })) as typeof fetch; };
  answer({ status_code: 20000, result: [{ items: [{ type: "maps_paid_item", title: "Ad", place_id: "x" }, { type: "maps_search", title: "Joe's", place_id: "p1", address: null, url: "https://j.test" }] }] });
  assert.deepEqual(await findListings("joe", "l", "p"), [{ placeId: "p1", name: "Joe's", address: "", website: "https://j.test", phone: "" }]);
  answer({ status_code: 40102 });
  assert.deepEqual(await findListings("joe", "l", "p"), []);
  answer({ status_code: 40200, status_message: "Payment Required" });
  await assert.rejects(findListings("joe", "l", "p"));
});
