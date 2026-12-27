import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { handle as done } from "../functions/order-complete.mts";
import { handle as download } from "../functions/starter-kit-download.mts";
import { handle as reserve } from "../functions/reserve.mts";
import { handle as admin } from "../functions/openings-admin.mts";
import type { Openings, OpeningsStore, SavedDeal } from "../lib/openings.mts";
import { reservationMade, reservationStarted, type Reserver } from "../lib/reservation-lead.mts";
import { SERVICES } from "../lib/services.mts";
import { usableKey } from "../lib/stripe.mts";

const LIVE = "sk_live_x", SITE = "https://evergreenleadsmachine.com";
const memory = (spots?: number, since = 0): OpeningsStore & { seen: Set<string>; deals: Map<string, SavedDeal>; value: Openings | null } => ({
  seen: new Set(), value: spots === undefined ? null : { spots, since },
  async read() { return this.value; }, async write(o) { this.value = o; },
  deals: new Map(), async readDeal(k) { return this.deals.get(k) ?? null; }, async writeDeal(k, d) { this.deals.set(k, d); },
  async firstTime(id) { const isNew = !this.seen.has(id); this.seen.add(id); return isNew; },
});
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

type World = { reservations?: object[];  customers?: string[]; session?: object; github?: number };
/** Stands in for Stripe and GitHub; records what was asked of them. */
function world(w: World = {}) {
  const calls: { url: URL; body: URLSearchParams; auth: string | null }[] = [];
  globalThis.fetch = (async (u: string, init: RequestInit = {}) => {
    const url = new URL(u);
    calls.push({ url, body: new URLSearchParams(String(init.body ?? "")), auth: new Headers(init.headers).get("authorization") });
    const q = url.searchParams;
    if (url.host.endsWith("github.com")) return new Response("ZIP", { status: w.github ?? 200 });
    if (url.pathname === "/v1/customers") return Response.json({ data: (w.customers ?? []).map((id) => ({ id })) });
    if (url.host === "evergreenleadsmachine.com") return new Response("ok");
    if (url.pathname === "/v1/checkout/sessions" && init.method === "GET") return Response.json({ data: (w.reservations ?? []).filter((r: any) => r.created >= Number(q.get("created[gte]"))), has_more: false });
    if (url.pathname === "/v1/checkout/sessions") return Response.json({ url: "https://checkout.stripe.com/c/pay/x" });
    return w.session ? Response.json(w.session) : Response.json({ error: { message: "No such session" } }, { status: 404 });
  }) as typeof fetch;
  return calls;
}
const created = (calls: ReturnType<typeof world>) => calls.find((c) => c.url.pathname === "/v1/checkout/sessions" && c.body.size > 0)?.body;
const kit = (o = {}) => ({ id: "cs_live_abcdefghij", livemode: true, mode: "payment", status: "complete", payment_status: "paid", currency: "usd", amount_total: 19900, line_items: { data: [{ price: { lookup_key: "starter_kit_199" }, quantity: 1 }] }, ...o });
const at = (path: string, id = "cs_live_abcdefghij") => new Request(`${SITE}${path}?session_id=${id}`);

test("the public site refuses to sell with a test key or no key", async () => {
  assert.equal(usableKey("sk_test_x", true), null);
  assert.equal(usableKey(undefined, true), null);
  assert.equal(usableKey("rk_live_x", true), "rk_live_x");
  assert.equal(usableKey("sk_test_x", false), "sk_test_x");
});
test("a paid kit downloads; the token is used only when set", async () => {
  let calls = world({ session: kit() });
  const r = await download(at("/starter-kit-download/"), LIVE, true, undefined);
  assert.equal(await r.text(), "ZIP");
  assert.equal(calls.at(-1)!.auth, null);
  calls = world({ session: kit() });
  await download(at("/starter-kit-download/"), LIVE, true, "tok");
  assert.equal(calls.at(-1)!.auth, "Bearer tok");
});
test("earlier $99 kit buyers still get the download", async () => {
  world({ session: kit({ amount_total: 9900, line_items: { data: [{ price: { lookup_key: "starter_kit" }, quantity: 1 }] } }) });
  assert.equal((await download(at("/starter-kit-download/"), LIVE, true, undefined)).status, 200);
});
test("no download for test, unpaid, underpaid, other or unknown purchases", async () => {
  const bad = [kit({ livemode: false }), kit({ payment_status: "unpaid" }), kit({ status: "open" }), kit({ amount_total: 9900 }), kit({ mode: "subscription" }), kit({ line_items: { data: [{ price: { lookup_key: "crm_monthly" }, quantity: 1 }] } }), kit({ line_items: { data: [{ price: { lookup_key: "constructor" }, quantity: 1 }] } }), undefined];
  for (const session of bad) {
    const calls = world({ session });
    assert.equal((await download(at("/starter-kit-download/"), LIVE, true, undefined)).status, 403);
    assert.ok(!calls.some((c) => c.url.host.includes("github")));
  }
  assert.equal((await download(at("/starter-kit-download/", "../customers"), LIVE, true, undefined)).status, 400);
});
test("a GitHub failure says the payment is confirmed", async () => {
  world({ session: kit(), github: 404 });
  const r = await download(at("/starter-kit-download/"), LIVE, true, undefined);
  assert.equal(r.status, 502);
  assert.match(await r.text(), /payment is confirmed/);
});
test("thank-you page fits what was bought", async () => {
  world({ session: kit() });
  assert.match(await (await done(at("/order-complete/"), LIVE, true, memory())).text(), /starter-kit-download/);
  world({ session: kit({ mode: "subscription", payment_status: "no_payment_required", amount_total: 0, line_items: { data: [{ price: { lookup_key: "bundle_monthly" }, quantity: 1 }] } }) });
  const html = await (await done(at("/order-complete/"), LIVE, true, memory())).text();
  for (const h of ["crm.", "rank.", "edit."]) assert.ok(html.includes(`https://${h}evergreenleadsmachine.com`));
  world({ session: kit({ status: "open", payment_status: "unpaid" }) });
  assert.equal((await done(at("/order-complete/"), LIVE, true, memory())).status, 403);
});

const held = (created: number, o = {}) => ({ id: "cs_live_held" + created + "xxxxxx", created, livemode: true, mode: "setup", status: "complete", customer: "cus_1", customer_details: { email: "joe@example.com" }, metadata: { kind: "reservation", service: "foundation", name: "Joe", business: "Joe's <b>Plumbing</b>", phone: "555", profile: "Joe's, Palmer" }, ...o });
const person = { name: "Joe", business: "Joe's", phone: "555", email: "Joe@Example.com", profile: "Joe's, Palmer", verified: "yes", agree: "yes" };
const hold = (slug: string, store: OpeningsStore, fields?: Record<string, string>) => reserve(new Request(`${SITE}/reserve/${slug}/`, fields ? { method: "POST", body: new URLSearchParams(fields) } : {}), slug, LIVE, store);

test("reserving saves a card and never charges, for every service", async () => {
  for (const slug of Object.keys(SERVICES).filter((k) => !SERVICES[k].retired)) {
    const calls = world();
    assert.equal((await hold(slug, memory(2), person)).status, 303);
    const b = created(calls)!;
    assert.equal(b.get("mode"), "setup");
    assert.equal(b.get("customer_email"), "joe@example.com");
    assert.equal(b.get("managed_payments[enabled]"), "false");
    assert.equal(b.get("metadata[service]"), slug);
    assert.ok(![...b.keys()].some((k) => k.startsWith("line_items")));
    for (const [k, v] of b) if (k.includes("metadata")) assert.ok(v.length <= 500);
  }
});
test("plans show their own price, minimum and account list", async () => {
  for (const [slug, price, terms] of [["profile-management", "$297", "Month to month from the start"], ["growth", "$997", "3-month minimum"], ["full-machine", "$1,897", "3-month minimum"]]) {
    world();
    const html = await (await hold(slug, memory(1))).text();
    for (const text of [price, terms, ...(slug === "profile-management" ? ["Google Business Profile that is set up"] : ["Google Search Console", "Ledgerline CRM app"])]) assert.ok(html.includes(text), `${slug}: ${text}`);
    assert.ok(!html.includes("No contracts"));
    const s = SERVICES[slug];
    assert.ok(`${s.price}. ${s.charged}`.length <= 490, "terms are stored whole");
  }
});
test("retired services can't be reserved, but earlier reservations keep their terms", async () => {
  for (const slug of ["basic", "ads", "basic-crm", "custom-crm", "custom-crm-data"]) {
    const calls = world();
    const r = await hold(slug, memory(2), person);
    assert.equal(r.status, 302);
    assert.equal(r.headers.get("location"), "/pricing/");
    assert.equal(calls.length, 0);
  }
  world({ session: held(1, { metadata: { kind: "reservation", service: "custom-crm", name: "Joe", business: "Joe's" } }) });
  assert.match(await (await done(at("/order-complete/"), LIVE, true, memory(1))).text(), /\$1,500 setup, then \$97 a month/);
});
test("no number set, zero, or all taken: waiting list, and nothing is created", async () => {
  for (const [store, reservations] of [[memory(), []], [memory(0), []], [memory(2, 100), [held(100), held(200)]]] as const) {
    const calls = world({ reservations: [...reservations] });
    const r = await hold("growth", store, person);
    assert.match(await r.text(), /waiting list/);
    assert.equal(created(calls), undefined);
  }
});
test("only finished reservations made after the number was set use a spot", async () => {
  world({ reservations: [held(50), held(150, { mode: "payment" }), held(160, { status: "open" }), held(170, { metadata: {} })] });
  assert.match(await (await hold("growth", memory(1, 100))).text(), /\$0 today/);
});
test("reservation needs every answer and both boxes", async () => {
  for (const k of Object.keys(person)) {
    const calls = world();
    assert.equal((await hold("foundation", memory(1), { ...person, [k]: "" })).status, 400, k);
    assert.equal(created(calls), undefined);
  }
});
test("thank-you page confirms no charge and notifies once", async () => {
  const store = memory(1);
  const calls = world({ session: held(1) });
  assert.match(await (await done(at("/order-complete/"), LIVE, true, store)).text(), /nothing was charged today/);
  await done(at("/order-complete/"), LIVE, true, store);
  assert.equal(calls.filter((c) => c.body.get("form-name") === "contact").length, 1);
  world({ session: held(1, { livemode: false }) });
  assert.equal((await done(at("/order-complete/"), LIVE, true, store)).status, 403);
});
test("a reservation never unlocks the kit download", async () => {
  world({ session: held(1) });
  assert.equal((await download(at("/starter-kit-download/"), LIVE, true, undefined)).status, 403);
});

test("the form is a lead before the card is saved, unless it is incomplete or from a bot", async () => {
  const send = async (fields: Record<string, string>) => {
    world();
    const leads: Reserver[] = [];
    await reserve(new Request(`${SITE}/reserve/growth/`, { method: "POST", body: new URLSearchParams(fields) }), "growth", LIVE, memory(1), (r) => void leads.push(r));
    return leads;
  };
  assert.deepEqual((await send(person)).map((r) => [r.email, r.service]), [["joe@example.com", "growth"]]);
  assert.equal((await send({ ...person, phone: "" })).length, 0);
  assert.equal((await send({ ...person, company_fax: "x" })).length, 0);
});
test("a saved card reaches the CRM once", async () => {
  const store = memory(1), made: Reserver[] = [];
  world({ session: held(1) });
  for (let i = 0; i < 2; i++) await done(at("/order-complete/"), LIVE, true, store, (r) => void made.push(r));
  assert.equal(made.length, 1);
});
test("one reservation is one deal: filled in twice, then moved when the card is saved", async () => {
  const sent: any[] = [];
  globalThis.fetch = (async (_u: string, i: RequestInit) => { sent.push(JSON.parse(String(i.body))); return Response.json({ deal_token: "tok" }); }) as typeof fetch;
  const store = memory(1), r: Reserver = { name: "Joe Smith", business: "Joe's", phone: "555", email: "joe@example.com", profile: "Joe's, Palmer", service: "growth" };
  await reservationStarted("start", r, store, 1e12);
  await reservationStarted("start", r, store, 1e12 + 3600_000);
  await reservationMade("made", { ...r, email: "Joe@example.com" }, store);
  await reservationMade("made", { ...r, service: "foundation" }, store);
  assert.deepEqual(sent.map((b) => [b.form_id, b.deal_token]), [["start", undefined], ["made", "tok"], ["made", undefined]]);
  assert.match(sent[0].service_details, /Growth[^]*Card not saved yet/);
});

const PASS = "correct horse battery", NOW = 1_800_000_000_000;
const visit = (store: OpeningsStore, fields?: Record<string, string>, cookie = "", pass: string | undefined = PASS, now = NOW) =>
  admin(new Request(`${SITE}/openings-admin/`, { headers: { cookie }, ...(fields ? { method: "POST", body: new URLSearchParams(fields) } : {}) }), pass, LIVE, store, true, now);
const signIn = async () => (await visit(memory(), { do: "login", passcode: PASS })).headers.get("set-cookie")!.split(";")[0];

test("admin: closed without a strong passcode, wrong passcode or a valid session", async () => {
  world({ reservations: [held(1_799_999_999)] });
  const store = memory(3);
  assert.equal((await visit(store, undefined, "", "")).status, 503);
  assert.equal((await visit(store, undefined, "", "short")).status, 503);
  assert.equal((await visit(store, { do: "login", passcode: "nope" })).status, 401);
  assert.ok(!(await (await visit(store)).text()).includes("Plumbing"));
  assert.equal((await visit(store, { do: "set", spots: "99" })).status, 401);
  const cookie = await signIn();
  assert.equal((await visit(store, { do: "set", spots: "99" }, cookie.replace(/.$/, (c) => (c === "0" ? "1" : "0")))).status, 401);
  assert.equal((await visit(store, { do: "set", spots: "99" }, cookie, PASS, NOW + 13 * 3600_000)).status, 401);
  assert.equal((await visit(store, { do: "set", spots: "99" }, cookie, "a different passcode")).status, 401);
  assert.equal(store.value!.spots, 3);
});
test("admin: set the number, see who reserved, safely escaped", async () => {
  world({ reservations: [held(1_800_000_000), held(1_799_999_000)] });
  const store = memory(), cookie = await signIn();
  assert.equal((await visit(store, { do: "set", spots: "4" }, cookie)).status, 303);
  assert.deepEqual(store.value, { spots: 4, since: 1_800_000_000 });
  const html = await (await visit(store, undefined, cookie)).text();
  assert.match(html, /3 spots open/);
  assert.ok(!html.includes("<b>Plumbing"));
  assert.equal((await visit(store, { do: "set", spots: "-1" }, cookie)).status, 400);
});
