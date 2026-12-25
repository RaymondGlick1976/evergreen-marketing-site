import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanData, type PortalData } from "../../lib/portal-fields.ts";
import { cleanHtml, cleanPage, homeDraft, hoursText, pageId, postDraft, serviceDraft, siteFrom, toWrite, type SavedPage } from "../../lib/page-drafts.ts";
import { handle as image } from "../functions/client-portal-image.mts";
import { handle, MAX_PAGES } from "../functions/client-portal-pages.mts";
import { clientKey, dropUnused, newClient, type FileStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";

const CLIENT = "0123456789ab", FILE = "a".repeat(32), OTHER = "b".repeat(32);
const pic = (id: string, name: string, note = "") => ({ id, name, type: "image/webp", size: 10, note });
const full: PortalData = cleanData({
  fields: {
    businessName: "Smith Roofing", phone: "413-555-0100", city: "Springfield", state: "MA", street: "1 Main St", zip: "01101", serviceType: "We go to them", category: "Roofer", oneSentence: "We fix roofs & gutters.",
    websiteImages: [pic(FILE, "new-roof.webp", "new slate roof"), pic(OTHER, "gutter.webp")], colorScheme: "Ocean", attributes: ["Licensed", "Insured"], years: "12",
    hours: { Monday: { status: "open", open: "08:00", close: "17:00" }, Tuesday: { status: "open", open: "08:00", close: "17:00" }, Wednesday: { status: "closed", open: "", close: "" }, Saturday: { status: "open", open: "09:30", close: "13:00" } },
  },
  lists: {
    services: [{ id: "s1", name: "Roof repair", shortDescription: "Leaks fixed fast.", included: "- Tear off\n- Cleanup", process: "1. We look\n2. We fix" }, { id: "s2", name: "" }],
    reviews: [{ id: "r1", name: "Ann", quote: "Great", stars: "5 stars" }, { id: "r2", name: "Bob", quote: "Fine" }],
    faqs: [{ id: "f1", name: "Do you do repairs?", answer: "Yes" }, { id: "f2", name: "No answer yet" }],
  },
});
const types = (p: { content: { type: string }[] }) => p.content.map((b) => b.type);
const block = (p: { content: { type: string; props: Record<string, any> }[] }, type: string) => p.content.find((b) => b.type === type)!.props;

test("a homepage draft uses the client's answers and photos", () => {
  const p = homeDraft(full, CLIENT, "Smith");
  assert.deepEqual(types(p), ["Hero", "TrustBar", "Services", "Gallery", "Testimonials", "FAQ", "QuoteForm", "Footer"]);
  assert.equal(block(p, "Hero").headline, "Roofer in Springfield");
  assert.equal(block(p, "Hero").sideImage, `/client-portal-image/${CLIENT}/${FILE}`);
  assert.equal(block(p, "Hero").sideImageAlt, "new slate roof");
  assert.deepEqual(block(p, "Services").items.map((i: any) => [i.title, i.linkHref]), [["Roof repair", "/roof-repair/"]]);
  // The review with no star rating is left out, because the block would show stars nobody gave.
  assert.deepEqual(block(p, "Testimonials").items.map((i: any) => [i.name, i.rating]), [["Ann", 5]]);
  assert.equal(block(p, "FAQ").items.length, 1);
});
test("nothing is made up for a client who has answered almost nothing", () => {
  const p = homeDraft(cleanData({ fields: { businessName: "Smith Roofing" } }), CLIENT, "Smith Roofing");
  assert.deepEqual(types(p), ["Hero", "QuoteForm", "Footer"]);
  assert.equal(block(p, "Hero").headline, "Smith Roofing");
});
test("a service page covers what they told us, and says what is still to write", () => {
  const p = serviceDraft(full, CLIENT, "Smith", full.lists.services![0]);
  assert.match(block(p, "ArticleText").content, /<h2>What's included<\/h2><ul><li><p>Tear off<\/p><\/li><li><p>Cleanup<\/p><\/li><\/ul>/);
  assert.deepEqual(block(p, "ProcessSteps").steps.map((s: any) => s.title), ["We look", "We fix"]);
  assert.equal(toWrite(p), 0);
  assert.equal(toWrite(serviceDraft(full, CLIENT, "Smith", { id: "x", name: "Gutters" })), 1);
});
test("a blog draft marks the parts to write and escapes what was typed", () => {
  const p = postDraft(full, CLIENT, "Smith", "How long does a roof take?", "Most take <2 days & a morning", "2026-12-25");
  assert.equal(p.root.props.date, "2026-12-25");
  assert.ok(block(p, "ArticleText").content.startsWith("<p>Most take &lt;2 days &amp; a morning</p>"));
  assert.equal(toWrite(p), 3);
});
test("the page's business details keep a hidden address hidden and use the chosen colors", () => {
  const site = siteFrom(full, CLIENT, "Smith");
  assert.equal(site.business.street, "");
  assert.equal(site.business.postalCode, "");
  assert.equal(site.theme.scheme, "ocean");
  assert.equal(site.business.hours, "Monday to Tuesday 8 AM to 5 PM, Saturday 9:30 AM to 1 PM");
  assert.equal(hoursText(undefined), "");
});
test("article text keeps its formatting and loses anything that could run", () => {
  assert.equal(cleanHtml(`<h2>Hi</h2><p style="text-align: center">a &lt; b <strong>c</strong></p>`), `<h2>Hi</h2><p style="text-align: center">a &lt; b <strong>c</strong></p>`);
  assert.equal(cleanHtml(`<img src=x onerror=alert(1)><p onclick="x()">Hi<script>bad()</script></p>`), "<p>Hibad()</p>");
  assert.equal(cleanHtml(`<a href="javascript:x()">a</a><a href="/b/" target="_blank">b</a>`), `<a>a</a><a href="/b/">b</a>`);
  assert.doesNotMatch(cleanHtml(`<img src=x onerror=alert(1)//<p>`), /<img/);
  assert.doesNotMatch(cleanHtml(`<<p>img src=x onerror=y>`), /<img/);
});
test("drafts come through saving unchanged", () => {
  for (const [kind, data] of [["home", homeDraft(full, CLIENT, "S")], ["service", serviceDraft(full, CLIENT, "S", full.lists.services![0])], ["post", postDraft(full, CLIENT, "S", "T", "", "2026-12-25")]] as const)
    assert.deepEqual(cleanPage({ kind, title: "T", data })!.data, data);
  assert.equal(cleanPage({ kind: "home", title: "T", data: { root: {}, content: [{ type: 1 }] } }), null);
  assert.equal(cleanPage({ kind: "else", title: "T", data: homeDraft(full, CLIENT, "S") }), null);
});

async function setup() {
  const client = newClient("Smith Roofing"), other = newClient("Jones");
  const store = { get: async (id) => [client, other].filter((c) => c.id === id).map((record) => ({ record, version: "1" }))[0] ?? null, put: async () => null, list: async () => [] } as PortalStore;
  const kept = new Map<string, { page: SavedPage; version: string }>();
  let n = 0;
  const pages: PageStore = {
    get: async (c, p) => kept.get(`${c}/${p}`) ?? null,
    put: async (c, page, v) => { const k = `${c}/${page.id}`; if ((kept.get(k)?.version ?? null) !== v) return null; const version = `v${++n}`; kept.set(k, { page, version }); return version; },
    list: async (c) => [...kept].filter(([k]) => k.startsWith(`${c}/`)).map(([, v]) => v.page),
    remove: async (c, p) => { kept.delete(`${c}/${p}`); },
  };
  const call = (key: string, id?: string, method = "GET", body?: object) => handle(new Request(`https://x.test/client-portal-pages/${id === undefined ? "" : `?id=${id}`}`, { method, headers: { "x-portal-key": key }, ...(body ? { body: JSON.stringify(body) } : {}) }), store, pages, {} as FileStore, null, true);
  return { call, pages, client, key: clientKey(client), otherKey: clientKey(other) };
}
const page = { kind: "home", title: "Homepage", data: homeDraft(full, CLIENT, "Smith") };

test("a page is created, opened, saved, listed and removed", async () => {
  const { call, key } = await setup();
  const made = await (await call(key, "home", "PUT", { page, version: null })).json();
  assert.equal(made.info.slug, "home");
  const opened = await (await call(key, "home")).json();
  assert.deepEqual(opened.page.data, page.data);
  assert.equal((await call(key, "home", "PUT", { page, version: opened.version })).status, 200);
  assert.equal((await call(key, "home", "PUT", { page, version: opened.version })).status, 409, "an older copy can't overwrite a newer one");
  assert.equal((await call(key, "home", "PUT", { page, version: null })).status, 409, "creating again can't overwrite it");
  const { pages } = await (await call(key)).json();
  assert.deepEqual(pages.map((p: any) => [p.id, p.title, "data" in p]), [["home", "Homepage", false]]);
  assert.equal((await call(key, "home", "DELETE")).status, 200);
  assert.equal((await call(key, "home")).status, 404);
});
test("pages need the client's own key and a real id", async () => {
  const { call, key, otherKey } = await setup();
  await call(key, "home", "PUT", { page, version: null });
  assert.equal((await call("", "home")).status, 401);
  assert.equal((await call(otherKey, "home")).status, 404);
  assert.equal((await call(otherKey, "home", "DELETE")).status, 200);
  assert.equal((await call(key, "home")).status, 200, "another client can't remove it");
  assert.equal((await call(key, "../x", "PUT", { page, version: null })).status, 400);
  assert.equal((await call(key, pageId("service", "s1"), "PUT", { page, version: null })).status, 400, "a homepage can't be saved as a service");
});
test("there is a limit on pages", async () => {
  const { call, key, pages, client } = await setup();
  for (let i = 0; i < MAX_PAGES; i++) await pages.put(client.id, { id: `post-${i}` } as SavedPage, null);
  assert.equal((await call(key, "home", "PUT", { page, version: null })).status, 409);
});
test("only pictures open without the key", async () => {
  const files = (type: string) => ({ meta: async (c, f) => (c === CLIENT && f === FILE ? { name: "a", type, size: 1, parts: 1 } : null), part: async () => new ArrayBuffer(1) }) as FileStore;
  assert.equal((await image(CLIENT, FILE, files("image/webp"))).status, 200);
  assert.equal((await image(CLIENT, FILE, files("application/pdf"))).status, 404);
  assert.equal((await image(CLIENT, OTHER, files("image/webp"))).status, 404);
  assert.equal((await image("x", FILE, files("image/webp"))).status, 404);
});
test("removing a photo from the answers keeps it while a page shows it", async () => {
  const { pages } = await setup(), removed: string[] = [];
  const files = { remove: async (_: string, f: string) => { removed.push(f); } } as FileStore;
  await pages.put(CLIENT, { id: "home", data: { root: { props: {} }, content: [{ type: "Hero", props: { sideImage: `/client-portal-image/${CLIENT}/${FILE}` } }] } } as unknown as SavedPage, null);
  await dropUnused(files, pages, CLIENT, full, cleanData({}));
  assert.deepEqual(removed, [OTHER]);
});
