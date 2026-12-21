import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { handle as buy } from "../functions/buy.mts";
import { handle as done } from "../functions/order-complete.mts";
import { handle as download } from "../functions/starter-kit-download.mts";
import { ITEMS } from "../lib/catalog.mts";
import { usableKey } from "../lib/stripe.mts";

const LIVE = "sk_live_x", SITE = "https://evergreenleadsmachine.com";
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

type World = { customers?: string[]; subs?: Record<string, { status: string; key: string }[]>; session?: object; amount?: number; github?: number };
/** Stands in for Stripe and GitHub; records what was asked of them. */
function world(w: World = {}) {
  const calls: { url: URL; body: URLSearchParams; auth: string | null }[] = [];
  const amounts = Object.fromEntries(Object.values(ITEMS).flatMap((i) => [i.oneTime, i.monthly, i.annual]).filter((p) => !!p).map((p) => [p.lookupKey, p.cents]));
  globalThis.fetch = (async (u: string, init: RequestInit = {}) => {
    const url = new URL(u);
    calls.push({ url, body: new URLSearchParams(String(init.body ?? "")), auth: new Headers(init.headers).get("authorization") });
    const q = url.searchParams;
    if (url.host.endsWith("github.com")) return new Response("ZIP", { status: w.github ?? 200 });
    if (url.pathname === "/v1/prices") return Response.json({ data: [{ id: "price_" + q.get("lookup_keys[]"), unit_amount: w.amount ?? amounts[q.get("lookup_keys[]")!], currency: "usd" }] });
    if (url.pathname === "/v1/customers") return Response.json({ data: (w.customers ?? []).map((id) => ({ id })) });
    if (url.pathname === "/v1/subscriptions") return Response.json({ data: (w.subs?.[q.get("customer")!] ?? []).map((s) => ({ status: s.status, items: { data: [{ price: { lookup_key: s.key } }] } })) });
    if (url.pathname === "/v1/checkout/sessions") return Response.json({ url: "https://checkout.stripe.com/c/pay/x" });
    return w.session ? Response.json(w.session) : Response.json({ error: { message: "No such session" } }, { status: 404 });
  }) as typeof fetch;
  return calls;
}
const post = (slug: string, fields: Record<string, string>) => buy(new Request(`${SITE}/buy/${slug}/`, { method: "POST", body: new URLSearchParams(fields) }), slug, LIVE);
const created = (calls: ReturnType<typeof world>) => calls.find((c) => c.url.pathname === "/v1/checkout/sessions")?.body;
const kit = (o = {}) => ({ id: "cs_live_abcdefghij", livemode: true, mode: "payment", status: "complete", payment_status: "paid", currency: "usd", amount_total: 19900, line_items: { data: [{ price: { lookup_key: "starter_kit_199" }, quantity: 1 }] }, ...o });
const at = (path: string, id = "cs_live_abcdefghij") => new Request(`${SITE}${path}?session_id=${id}`);

test("the public site refuses to sell with a test key or no key", async () => {
  assert.equal(usableKey("sk_test_x", true), null);
  assert.equal(usableKey(undefined, true), null);
  assert.equal(usableKey("rk_live_x", true), "rk_live_x");
  assert.equal(usableKey("sk_test_x", false), "sk_test_x");
  assert.equal((await buy(new Request(`${SITE}/buy/crm/`), "crm", null)).status, 503);
});
test("every item shows an order page; unknown items and prototype names are 404", async () => {
  for (const s of Object.keys(ITEMS)) assert.equal((await buy(new Request(`${SITE}/buy/${s}/`), s, LIVE)).status, 200);
  for (const s of ["nope", "constructor"]) assert.equal((await buy(new Request(`${SITE}/buy/${s}/`), s, LIVE)).status, 404);
});
test("kit checkout: one-time, right price, no extra customer record, no trial", async () => {
  const calls = world();
  const r = await post("starter-kit", { email: " Joe@Example.com " });
  assert.equal(r.status, 303);
  const b = created(calls)!;
  assert.equal(b.get("mode"), "payment");
  assert.equal(b.get("line_items[0][price]"), "price_starter_kit_199");
  assert.equal(b.get("customer_creation"), "if_required");
  assert.equal(b.get("customer_email"), "joe@example.com");
  assert.equal(b.get("subscription_data[trial_period_days]"), null);
});
test("new subscriber gets a 7-day trial at the chosen interval", async () => {
  const calls = world();
  await post("crm", { email: "a@b.co", interval: "annual" });
  assert.equal(created(calls)!.get("line_items[0][price]"), "price_crm_annual");
  assert.equal(created(calls)!.get("subscription_data[trial_period_days]"), "7");
});
test("a past subscriber gets no second trial, even on a second customer record", async () => {
  const calls = world({ customers: ["cus_new", "cus_old"], subs: { cus_old: [{ status: "canceled", key: "tracker_monthly" }] } });
  assert.equal((await post("crm", { email: "a@b.co" })).status, 303);
  assert.equal(created(calls)!.get("subscription_data[trial_period_days]"), null);
});
test("no double billing: same tool or overlapping bundle is stopped", async () => {
  for (const [slug, key] of [["crm", "crm_monthly"], ["crm", "bundle_annual"], ["bundle", "tracker_monthly"]]) {
    const calls = world({ customers: ["c"], subs: { c: [{ status: "active", key }] } });
    assert.equal((await post(slug, { email: "a@b.co" })).status, 409);
    assert.equal(created(calls), undefined);
  }
});
test("another Page Builder site can always be added", async () => {
  const calls = world({ customers: ["c"], subs: { c: [{ status: "active", key: "bundle_monthly" }] } });
  assert.equal((await post("page-builder", { email: "a@b.co" })).status, 303);
  assert.equal(created(calls)!.get("line_items[0][adjustable_quantity][enabled]"), "true");
});
test("refuses when Stripe's price differs from the page", async () => {
  const calls = world({ amount: 9900 });
  assert.equal((await post("starter-kit", { email: "a@b.co" })).status, 503);
  assert.equal(created(calls), undefined);
});
test("bad email is rejected and escaped", async () => {
  world();
  const r = await post("crm", { email: `"><script>x` });
  assert.equal(r.status, 400);
  assert.ok(!(await r.text()).includes("<script>x"));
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
  assert.match(await (await done(at("/order-complete/"), LIVE, true)).text(), /starter-kit-download/);
  world({ session: kit({ mode: "subscription", payment_status: "no_payment_required", amount_total: 0, line_items: { data: [{ price: { lookup_key: "bundle_monthly" }, quantity: 1 }] } }) });
  const html = await (await done(at("/order-complete/"), LIVE, true)).text();
  for (const h of ["crm.", "rank.", "edit."]) assert.ok(html.includes(`https://${h}evergreenleadsmachine.com`));
  world({ session: kit({ status: "open", payment_status: "unpaid" }) });
  assert.equal((await done(at("/order-complete/"), LIVE, true)).status, 403);
});
