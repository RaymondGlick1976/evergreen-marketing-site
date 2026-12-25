import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { answerText, cleanData, FILE_PART_BYTES, MAX_FILE_BYTES, MAX_ITEMS, progress, suggestedPages, TABS, unusedIdeas, type Field } from "../../lib/portal-fields.ts";
import { canName, cropBox, fileName, fitWithin, renamed } from "../../lib/image-tools.ts";
import { handle as admin } from "../functions/client-portal-admin.mts";
import { handle as filesApi, sniff } from "../functions/client-portal-file.mts";
import { handle as portal } from "../functions/client-portal-data.mts";
import { clientKey, newClient, type ClientRecord, type FileStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";

const SITE = "https://evergreenleadsmachine.com", PASS = "correct horse battery";
function memory(): PortalStore & { rows: Map<string, { record: ClientRecord; version: string }> } {
  let n = 0;
  return {
    rows: new Map(),
    async get(id) { return structuredClone(this.rows.get(id)) ?? null; },
    async put(record, version) {
      if ((this.rows.get(record.id)?.version ?? null) !== version) return null;
      const next = `v${++n}`;
      this.rows.set(record.id, { record: structuredClone(record), version: next });
      return next;
    },
    async list() { return [...this.rows.values()].map((r) => r.record); },
  };
}
/** One shared set of uploads: file ids are random, so tests don't collide. */
const blobs = new Map<string, any>();
const files: FileStore = {
  meta: async (c, f) => blobs.get(`meta/${c}/${f}`) ?? null,
  finish: async (c, f, m) => { blobs.set(`meta/${c}/${f}`, m); },
  putPart: async (c, f, n, b) => { blobs.set(`part/${c}/${f}/${n}`, b); },
  part: async (c, f, n) => blobs.get(`part/${c}/${f}/${n}`) ?? null,
  count: async (c) => [...blobs.keys()].filter((k) => k.startsWith(`meta/${c}/`)).length,
  remove: async (c, f) => { for (const k of blobs.keys()) if (k.includes(`/${c}/${f}`)) blobs.delete(k); },
};
const saved = new Map<string, any>();
let turn = 0;
const pages: PageStore = {
  get: async (c, p) => structuredClone(saved.get(`${c}/${p}`)) ?? null,
  put: async (c, p, version) => {
    if ((saved.get(`${c}/${p.id}`)?.version ?? null) !== version) return null;
    const next = `p${++turn}`;
    saved.set(`${c}/${p.id}`, { page: structuredClone(p), version: next });
    return next;
  },
  list: async (c) => [...saved].filter(([k]) => k.startsWith(`${c}/`)).map(([, v]) => structuredClone(v.page)),
  remove: async (c, p) => { saved.delete(`${c}/${p}`); },
};
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
function mailbox() {
  const sent: URLSearchParams[] = [];
  globalThis.fetch = (async (_: string, init: RequestInit) => { sent.push(new URLSearchParams(String(init.body))); return new Response("ok"); }) as typeof fetch;
  return sent;
}
async function setup() {
  const store = memory(), client = newClient("Smith Roofing");
  await store.put(client, null);
  return { store, client, key: clientKey(client) };
}
const call = (store: PortalStore, key: string, body?: object, now?: Date) => portal(new Request(`${SITE}/client-portal-data/`, { method: body ? "PUT" : "GET", headers: { "x-portal-key": key }, ...(body ? { body: JSON.stringify(body) } : {}) }), store, files, pages, true, now);

test("a client opens, saves and comes back to their answers", async () => {
  const { store, key } = await setup();
  const first = await (await call(store, key)).json();
  assert.equal(first.data.fields.businessName, "Smith Roofing");
  const data = { fields: { ...first.data.fields, phone: "413-555-0100" }, lists: { services: [{ id: "a", name: "Roof repair", shortDescription: "Leaks", description: "The long version" }] } };
  assert.equal((await call(store, key, { data, version: first.version })).status, 200);
  const again = await (await call(store, key)).json();
  assert.equal(again.data.fields.phone, "413-555-0100");
  assert.deepEqual(again.data.lists.services, data.lists.services);
});
test("a wrong, partial or missing key gets nothing", async () => {
  const { store, key, client } = await setup();
  for (const bad of ["", client.id, `${client.id}.`, key.slice(0, -1), `${client.id}.${"a".repeat(32)}`, `000000000000.${client.secret}`]) assert.equal((await call(store, bad)).status, 401, bad);
});
test("an older tab can't overwrite newer answers", async () => {
  const { store, key } = await setup();
  const { version, data } = await (await call(store, key)).json();
  assert.equal((await call(store, key, { data: { ...data, fields: { phone: "new" } }, version })).status, 200);
  assert.equal((await call(store, key, { data: { ...data, fields: { phone: "old" } }, version })).status, 409);
  assert.equal((await (await call(store, key)).json()).data.fields.phone, "new");
});
test("bad bodies are refused and leave the answers alone", async () => {
  const { store, key } = await setup();
  const { version } = await (await call(store, key)).json();
  assert.equal((await call(store, key, { version })).status, 400);
  assert.equal((await call(store, key, { version, data: "x".repeat(1_000_001) })).status, 413);
  assert.equal((await (await call(store, key)).json()).version, version);
});
test("finishing sends one message, not one per click", async () => {
  const { store, key } = await setup(), sent = mailbox();
  const at = (min: number) => new Date(Date.UTC(2027, 0, 1, 12, min));
  let { version, data } = await (await call(store, key)).json();
  for (const min of [0, 1, 30]) ({ version } = await (await call(store, key, { data, version, finish: true }, at(min))).json());
  assert.equal(sent.length, 2);
  assert.match(sent[0].get("message")!, /^Smith Roofing sent/);
});
test("only known questions are kept, at the lengths shown", () => {
  const d = cleanData({
    fields: { description: "x".repeat(900), secret: "no", __proto__: { x: 1 }, serviceType: "Nonsense", payments: ["Cash", "Gold"], hours: { Monday: { status: "open", open: "08:00", close: "25:00" }, Funday: {} } },
    lists: { services: [{ id: "a", name: "One", evil: 1 }, { id: "a", name: "Copy" }, { id: "<b>" }, "x"], towns: Array.from({ length: 100 }, (_, i) => ({ id: `t${i}`, name: "T" })), unknown: [] },
  });
  assert.equal((d.fields.description as string).length, 750);
  assert.deepEqual(Object.keys(d.fields).sort(), ["description", "hours", "payments", "serviceType"]);
  assert.deepEqual([d.fields.serviceType, d.fields.payments], ["", ["Cash"]]);
  assert.deepEqual(d.fields.hours, { Monday: { status: "open", open: "08:00", close: "" } });
  assert.deepEqual(d.lists.services, [{ id: "a", name: "One" }]);
  assert.equal(d.lists.towns!.length, MAX_ITEMS);
  assert.deepEqual(Object.keys(d.lists).sort(), ["services", "towns"]);
  assert.deepEqual(cleanData(null), { fields: {}, lists: {} });
});
test("question names don't clash, and choices have options", () => {
  const all = TABS.flatMap((t) => t.sections);
  // "Start here" repeats questions from other tabs on purpose
  const keys = TABS.filter((t) => !t.start).flatMap((t) => t.sections).flatMap((s) => (s.list ? [] : s.fields.map((f) => f.key)));
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
  for (const s of all) for (const f of s.fields) if (f.kind === "choice" || f.kind === "checks") assert.ok(f.options?.length, f.key);
  // A question asked on two tabs must mean the same thing on both
  for (const s of all) for (const o of all) if (s.list && s.list === o.list) for (const f of s.fields) { const g: Field | undefined = o.fields.find((x) => x.key === f.key); if (g) assert.deepEqual(f, g); }
});
test("hours read naturally", () => {
  assert.equal(answerText({ Monday: { status: "open", open: "08:00", close: "17:30" }, Tuesday: { status: "closed", open: "", close: "" }, Wednesday: { status: "open", open: "00:15", close: "12:00" } }), "Monday: 8:00 AM to 5:30 PM\nTuesday: Closed\nWednesday: 12:15 AM to 12:00 PM");
});

const visit = (store: PortalStore, o: { form?: Record<string, string>; cookie?: string; query?: string } = {}) => admin(new Request(`${SITE}/client-portal-admin/${o.query ?? ""}`, { method: o.form ? "POST" : "GET", headers: { ...(o.cookie ? { cookie: o.cookie } : {}) }, ...(o.form ? { body: new URLSearchParams(o.form) } : {}) }), PASS, store, files, pages, null);
const signIn = async (store: PortalStore) => (await visit(store, { form: { do: "login", passcode: PASS } })).headers.get("set-cookie")!.split(";")[0];

test("the admin page shows nothing without the passcode", async () => {
  const { store, client } = await setup();
  assert.equal((await visit(store, { form: { do: "login", passcode: "nope" } })).status, 401);
  assert.equal((await visit(store, { form: { do: "add", name: "X" } })).status, 401);
  for (const query of ["", `?client=${client.id}`, `?client=${client.id}&format=json`]) assert.doesNotMatch(await (await visit(store, { query })).text(), /Smith/);
  assert.equal(store.rows.size, 1);
  // The openings page's cookie doesn't open this one
  assert.doesNotMatch(await (await visit(store, { cookie: (await signIn(store)).replace("client_portal_admin", "openings_admin") })).text(), /Smith/);
});
test("adding a client gives a link that works, and a new link turns the old one off", async () => {
  const store = memory(), cookie = await signIn(store);
  const to = (await visit(store, { cookie, form: { do: "add", name: "A <b>& Sons" } })).headers.get("location")!;
  const query = to.slice(to.indexOf("?"));
  const link = async () => /client-portal\/#([\w.-]+)/.exec(await (await visit(store, { cookie, query })).text())![1];
  const old = await link();
  assert.equal((await call(store, old)).status, 200);
  await visit(store, { cookie, form: { do: "new-link", client: query.split("=")[1] } });
  assert.equal((await call(store, old)).status, 401);
  assert.equal((await (await call(store, await link())).json()).name, "A <b>& Sons");
});
test("answers are shown as text and the download leaves the link out", async () => {
  const { store, key, client } = await setup(), cookie = await signIn(store);
  const { version } = await (await call(store, key)).json();
  await call(store, key, { version, data: { fields: { story: "<script>x</script>\nline two" }, lists: { services: [{ id: "a", name: "Repair", description: "Long" }, { id: "b" }] } } });
  const html = await (await visit(store, { cookie, query: `?client=${client.id}` })).text();
  assert.match(html, /&lt;script&gt;x&lt;\/script&gt;<br>line two/);
  assert.doesNotMatch(html, /No name yet/);
  const file = await (await visit(store, { cookie, query: `?client=${client.id}&format=json` })).text();
  assert.match(file, /"Repair"/);
  assert.doesNotMatch(file, new RegExp(client.secret));
});

const PNG = Buffer.from("89504e470d0a1a0a0000000d", "hex");
const fid = (n: number) => String(n).padStart(32, "0");
const put = (store: PortalStore, key: string, id: string, body: Uint8Array<ArrayBuffer>, o: { part?: number; size?: number; name?: string } = {}) => filesApi(new Request(`${SITE}/client-portal-file/?${new URLSearchParams({ id, part: String(o.part ?? 0), size: String(o.size ?? body.length), name: o.name ?? "ad.png" })}`, { method: "PUT", headers: { "x-portal-key": key }, body }), store, files);
const fetchFile = (store: PortalStore, key: string, id: string) => filesApi(new Request(`${SITE}/client-portal-file/?id=${id}`, { headers: { "x-portal-key": key } }), store, files);
const bytes = (n: number) => { const b = new Uint8Array(n).fill(7); b.set(PNG); return b; };

test("a large upload comes back whole, only for its owner", async () => {
  const { store, key } = await setup(), other = newClient("Other");
  await store.put(other, null);
  const all = bytes(FILE_PART_BYTES + 10), id = fid(1);
  assert.equal((await put(store, key, id, all.slice(0, FILE_PART_BYTES), { size: all.length })).status, 200);
  assert.equal((await fetchFile(store, key, id)).status, 404);
  const { file } = await (await put(store, key, id, all.slice(FILE_PART_BYTES), { part: 1, size: all.length, name: "../My ad's.png" })).json();
  assert.deepEqual(file, { id, name: ".. My ad's.png", type: "image/png", size: all.length });
  const res = await fetchFile(store, key, id);
  assert.equal(res.headers.get("content-type"), "image/png");
  assert.ok(Buffer.from(await res.arrayBuffer()).equals(Buffer.from(all)));
  assert.equal((await fetchFile(store, clientKey(other), id)).status, 404);
  assert.equal((await fetchFile(store, "nope", id)).status, 401);
  assert.equal((await put(store, key, id, bytes(20))).status, 409);
});
test("wrong types, sizes and missing pieces are refused", async () => {
  const { store, key } = await setup();
  assert.equal((await put(store, key, fid(2), new TextEncoder().encode("<svg onload=x>"))).status, 415);
  assert.equal((await put(store, key, fid(3), bytes(20), { size: MAX_FILE_BYTES + 1 })).status, 413);
  assert.equal((await put(store, key, fid(4), bytes(20), { size: 30 })).status, 400);
  assert.equal((await put(store, key, fid(5), new Uint8Array(10), { part: 1, size: FILE_PART_BYTES + 10 })).status, 400);
  assert.equal((await put(store, key, "../x", bytes(20))).status, 400);
  assert.equal(sniff(Uint8Array.from(Buffer.from("\0\0\0\x18ftypheic", "latin1")).buffer), null);
  assert.equal(sniff(Uint8Array.from(Buffer.from("\0\0\0\x18ftypisom", "latin1")).buffer), "video/mp4");
});
test("an upload is kept while an ad uses it, shown to the admin, and deleted after", async () => {
  const { store, key, client } = await setup(), cookie = await signIn(store), id = fid(6);
  const { file } = await (await put(store, key, id, bytes(20))).json();
  let { version } = await (await call(store, key)).json();
  const ad = { id: "a", name: "Spring", headlines: "One\nTwo", files: [file, { id: "bad", name: "x", type: "text/html" }] };
  ({ version } = await (await call(store, key, { version, data: { fields: {}, lists: { facebookAds: [ad] } } })).json());
  assert.deepEqual((await (await call(store, key)).json()).data.lists.facebookAds[0].files, [file]);
  assert.match(await (await visit(store, { cookie, query: `?client=${client.id}` })).text(), new RegExp(`<img src="[^"]+file=${id}&amp;as=[^"]+"`));
  assert.equal((await visit(store, { cookie, query: `?client=${client.id}&file=${id}` })).headers.get("content-type"), "image/png");
  assert.match((await visit(store, { cookie, query: `?client=${client.id}&file=${id}&as=oak-door.png` })).headers.get("content-disposition")!, /''oak-door\.png$/);
  assert.match((await visit(store, { query: `?client=${client.id}&file=${id}` })).headers.get("content-type")!, /html/);
  await call(store, key, { version, data: { fields: {}, lists: {} } });
  assert.equal((await fetchFile(store, key, id)).status, 404);
});
test("pictures are cut to size without stretching", () => {
  const square = { width: 1080, height: 1080 };
  assert.deepEqual(cropBox(4000, 3000, square, { x: 50, y: 50 }), { x: 500, y: 0, width: 3000, height: 3000, tooSmall: false });
  assert.deepEqual(cropBox(4000, 3000, square, { x: 100, y: 0 }).x, 1000);
  assert.equal(cropBox(400, 300, square, { x: 50, y: 50 }).tooSmall, true);
  assert.deepEqual([fitWithin(6000, 3000, 2400), fitWithin(800, 600, 2400)], [{ width: 2400, height: 1200 }, { width: 800, height: 600 }]);
  assert.equal(fileName("Front Door (2).JPG", "jpeg", { name: "Square post", ...square }), "front-door-2-square-post-1080x1080.jpg");
  assert.equal(fileName("....png", "webp"), "picture.webp");
});
test("suggested pages follow the services and towns, and skip pages already listed", () => {
  const d = cleanData({ lists: { services: [{ id: "a", name: "Roof repair" }, { id: "b" }], towns: [{ id: "a", name: "Palmer", ownPage: "Yes" }, { id: "b", name: "Ware", ownPage: "No" }], pages: [{ id: "a", name: "home" }] } });
  assert.deepEqual(suggestedPages(d).map((p) => p.name), ["About us", "Services", "Locations", "Our work", "Blog", "Contact", "Roof repair", "Palmer"]);
});
test("sample reasons disappear once used", () => {
  const s = TABS.flatMap((t) => t.sections).find((x) => x.id === "reasons");
  assert.ok(s?.list && s.ideas);
  const left = unusedIdeas(s, [{ id: "a", name: "free estimates" }]).map((i) => i.name);
  assert.equal(left.length, s.ideas.length - 1);
  assert.ok(!left.includes("Free estimates"));
});
test("a short description becomes the file name", () => {
  assert.equal(renamed("kucejko-door-style.webp", "Oak arched panel door"), "oak-arched-panel-door.webp");
  assert.equal(renamed("a.webp", "Susan's caf\u00e9 counter", [], ["susans-cafe-counter.webp"]), "susans-cafe-counter-2.webp");
  const sizes = [{ name: "Square post", width: 1080, height: 1080 }];
  assert.equal(renamed("img-1-square-post-1080x1080.jpg", "white kitchen", sizes), "white-kitchen-square-post-1080x1080.jpg");
  assert.deepEqual(["door", "oak door", "one two three four five", "one two three four five six", "oak - ", ""].map(canName), [false, true, true, false, false, false]);
});
test("Start here repeats real questions and counts each one", () => {
  const start = TABS.find((t) => t.start)!, rest = TABS.filter((t) => !t.start).flatMap((t) => t.sections);
  for (const s of start.sections) for (const f of s.fields) {
    const same = rest.filter((o) => o.list === s.list).flatMap((o) => o.fields).find((g) => g.key === f.key);
    assert.deepEqual({ ...f, label: "" }, { ...same, label: "" }, f.key);
  }
  assert.equal(progress(start, cleanData({})), "0 of 16 answered");
  assert.equal(progress(start, cleanData({ fields: { businessName: "Smith" }, lists: { services: [{ id: "a", name: "Roofs" }], towns: [{ id: "a" }] } })), "2 of 16 answered");
});
test("spreadsheets are allowed by name and contents, and always download", async () => {
  const b = (s: string) => Uint8Array.from(Buffer.from(s, "latin1")).buffer;
  assert.equal(sniff(b("name,phone"), "customers.CSV"), "text/csv");
  assert.equal(sniff(b("<html>"), "page.html"), null);
  assert.equal(sniff(b("a\0b"), "x.csv"), null);
  assert.match(sniff(b("PK\x03\x04rest"), "list.xlsx")!, /spreadsheetml/);
  assert.equal(sniff(b("PK\x03\x04rest"), "app.zip"), null);
  const { store, key } = await setup();
  const id = "c".repeat(32), headers = { "x-portal-key": key };
  assert.equal((await filesApi(new Request(`${SITE}/client-portal-file/?id=${id}&part=0&size=10&name=c.csv`, { method: "PUT", headers, body: "name,phone" }), store, files)).status, 200);
  assert.match((await filesApi(new Request(`${SITE}/client-portal-file/?id=${id}`, { headers }), store, files)).headers.get("content-disposition")!, /^attachment/);
});
