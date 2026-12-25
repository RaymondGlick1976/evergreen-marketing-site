import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { afterEach, test } from "node:test";
import { cleanData, HERO_STYLE_NAMES } from "../../lib/portal-fields.ts";
import { BLOCKS, HERO_STYLES, heroSettings, heroStyleOf, homeDraft, livePages, pageId, postDraft, sitePath, type SavedPage } from "../../lib/page-drafts.ts";
import { handle } from "../functions/client-portal-pages.mts";
import { clientKey, newClient, type FileStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";
import { siteRepo, TEST_BRANCH } from "../lib/site-repo.mts";
import { fakeGithub } from "./fake-github.mts";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const REPO = "someone/client-site", PHOTO = "c".repeat(32);
const HERO = { type: "Hero", props: { id: "h", headline: "Old words", sideImage: "/images/hero/shed.webp", extra: "kept" } };
const start = {
  "content/site.json": JSON.stringify({ business: { name: "Smith", url: "https://smith.test/", logo: "/images/logo.webp" }, theme: {} }),
  "puck/config.tsx": "Hero, ArticleText, CTABanner, BlogList, Footer, QuoteForm, Services, TrustBar",
  "content/pages/home.json": JSON.stringify({ root: { props: { title: "Smith" } }, content: [HERO], zones: {} }),
  "content/pages/metal-roofing.json": JSON.stringify({ root: { props: { title: "Metal Roofing | Smith" } }, content: [HERO], zones: {} }),
  "content/pages/viewer.json": JSON.stringify({ root: {}, content: [{ type: "BuildingViewer", props: {} }], zones: {} }),
};
function setup(isProduction = true) {
  const client = { ...newClient("Smith"), site: { repo: REPO, branch: "main" } }, other = newClient("Jones");
  client.data = cleanData({ fields: { businessName: "Smith", websiteImages: [{ id: PHOTO, name: "New Slate Roof.webp", type: "image/webp", size: 3 }] } });
  const store = { get: async (id) => { const record = [client, other].find((c) => c.id === id); return record ? { record, version: "1" } : null; } } as PortalStore;
  const kept = new Map<string, { page: SavedPage; version: string }>();
  let n = 0;
  const pages: PageStore = {
    get: async (c, p) => structuredClone(kept.get(`${c}/${p}`)) ?? null,
    put: async (c, page, v) => { const k = `${c}/${page.id}`; if ((kept.get(k)?.version ?? null) !== v) return null; const version = `v${++n}`; kept.set(k, { page: structuredClone(page), version }); return version; },
    list: async (c) => [...kept].filter(([k]) => k.startsWith(`${c}/`)).map(([, v]) => v.page),
    remove: async (c, p) => { kept.delete(`${c}/${p}`); },
  };
  const files = { meta: async (c, f) => (c === client.id && f === PHOTO ? { name: "New Slate Roof.webp", type: "image/webp", size: 3, parts: 1 } : null), part: async () => new TextEncoder().encode("pic").buffer } as unknown as FileStore;
  const github = fakeGithub(REPO, start);
  globalThis.fetch = github.fetch as typeof fetch;
  const call = async (id: string | undefined, method = "GET", body?: object, key = clientKey(client)) => {
    const res = await handle(new Request(`https://x.test/client-portal-pages/${id ? `?id=${id}` : ""}`, { method, headers: { "x-portal-key": key }, ...(body ? { body: JSON.stringify(body) } : {}) }), store, pages, files, siteRepo("token", isProduction), isProduction);
    return { status: res.status, ...(await res.json()) };
  };
  const publish = async (id: string, replace?: string) => call(id, "POST", { do: "publish", version: (await call(id)).version, replace });
  const load = (id: string, slug: string) => call(id, "POST", { do: "load", slug });
  return { call, publish, load, github, client, otherKey: clientKey(other) };
}

test("the website's pages are listed with its own colors and full picture addresses", async () => {
  const { call } = setup();
  const { site } = await call(undefined);
  assert.deepEqual(site.pages, [{ kind: "home", slug: "home" }, { kind: "page", slug: "metal-roofing" }, { kind: "page", slug: "viewer" }]);
  assert.equal(site.settings.business.logo, "https://smith.test/images/logo.webp");
  assert.equal(site.url, "https://smith.test");
  assert.ok(site.blocks.includes("TrustBar") && !site.blocks.includes("FAQ"));
});
test("a page is loaded, changed and published back without losing anything", async () => {
  const { call, load, publish, github } = setup();
  const id = pageId("page", "metal-roofing"), { page, version } = await load(id, "metal-roofing");
  assert.equal(page.title, "Metal roofing");
  assert.equal(page.data.content[0].props.sideImage, "https://smith.test/images/hero/shed.webp");
  page.data.content[0].props.headline = "New words";
  assert.equal((await call(id, "PUT", { page: { ...page, title: "Another title" }, version })).status, 200);
  const out = await publish(id);
  assert.equal(out.url, "https://smith.test/metal-roofing/", "it keeps its address when the title changes");
  assert.equal(out.info.live.at, out.info.updatedAt);
  const live = JSON.parse(github.text("content/pages/metal-roofing.json")!);
  assert.deepEqual(live.content[0].props, { ...HERO.props, headline: "New words" });
  assert.deepEqual(live.zones, {});
  assert.equal(github.commits.size, 2);
  await publish(id);
  assert.equal(github.commits.size, 2, "publishing with no changes doesn't rebuild the website");
});
test("photos go to the website with the page, in one change", async () => {
  const { call, publish, github, client } = setup();
  const data = homeDraft(client.data, client.id, "Smith");
  await call("home", "PUT", { page: { kind: "home", title: "Homepage", data }, version: null });
  const first = await publish("home");
  assert.equal(first.status, 409);
  assert.equal(first.error, "live", "it asks before writing over a homepage it didn't load");
  assert.equal(github.commits.size, 1);
  assert.equal((await publish("home", first.sha)).status, 200);
  assert.equal(github.commits.size, 2);
  assert.equal(github.text("public/images/uploads/new-slate-roof-cccccccc.webp"), "pic");
  const live = github.text("content/pages/home.json")!;
  assert.match(live, /"\/images\/uploads\/new-slate-roof-cccccccc\.webp"/);
  assert.doesNotMatch(live, /client-portal-image/);
});
test("a change made on the website in the meantime isn't written over", async () => {
  const { load, publish, github } = setup();
  await load("home", "home");
  github.edit("content/pages/home.json", `{"root":{},"content":[]}`);
  assert.equal((await publish("home")).error, "live");
  assert.equal(github.text("content/pages/home.json"), `{"root":{},"content":[]}`);
});
test("the test copy never touches the live branch", async () => {
  const { call, load, publish, github } = setup(false);
  const main = github.refs.get("heads/main");
  const { page, version } = await load("home", "home");
  page.data.content[0].props.headline = "Trying it";
  await call("home", "PUT", { page, version });
  const out = await publish("home");
  assert.equal(out.status, 200);
  assert.equal(out.url, "");
  assert.equal(github.refs.get("heads/main"), main);
  assert.match(github.text("content/pages/home.json", TEST_BRANCH)!, /Trying it/);
  page.data.content[0].props.headline = "Again";
  await call("home", "PUT", { page, version: out.version });
  assert.equal((await publish("home")).status, 200);
  assert.match(github.text("content/pages/home.json", TEST_BRANCH)!, /Again/);
});
test("the first blog post adds the blog page, and unfinished posts don't publish", async () => {
  const { call, publish, github, client } = setup();
  const data = postDraft(client.data, client.id, "Smith", "How long does a roof take?", "", "2026-12-25"), id = pageId("post", "b1");
  const { version } = await call(id, "PUT", { page: { kind: "post", title: "How long does a roof take?", data }, version: null });
  assert.equal((await publish(id)).error, "write");
  const done = JSON.parse(JSON.stringify(data).replaceAll("[Write this part]", "Done."));
  await call(id, "PUT", { page: { kind: "post", title: "How long does a roof take?", data: done }, version });
  assert.equal((await publish(id)).url, "https://smith.test/blog/how-long-does-a-roof-take/");
  assert.ok(github.text("content/posts/how-long-does-a-roof-take.json"));
  assert.match(github.text("content/pages/blog.json")!, /BlogList/);
});
test("pages with blocks one side doesn't have are left alone", async () => {
  const { call, load, publish, github } = setup();
  assert.deepEqual((await load(pageId("page", "viewer"), "viewer")).blocks, ["BuildingViewer"]);
  const id = pageId("service", "s1");
  await call(id, "PUT", { page: { kind: "service", title: "Gutters", data: { root: { props: {} }, content: [{ type: "FAQ", props: {} }] } }, version: null });
  assert.deepEqual((await publish(id)).blocks, ["FAQ"]);
  assert.equal(github.commits.size, 1);
});
test("only a connected client's own pages can be published", async () => {
  const { call, load, otherKey, github } = setup();
  await load("home", "home");
  assert.equal((await call("home", "POST", { do: "publish" }, otherKey)).error, "no-site");
  assert.equal((await call("home", "POST", { do: "publish" }, "")).status, 401);
  assert.equal((await load(pageId("page", "x"), "../../puck/config")).status, 404);
  assert.equal(github.commits.size, 1);
});
test("page addresses stay inside the content folders", () => {
  assert.equal(sitePath("page", "home"), null);
  assert.equal(sitePath("service", "roof-repair"), "content/pages/roof-repair.json");
  assert.equal(sitePath("post", "../x"), null);
  assert.deepEqual(livePages(["content/pages/a/b.json", "content/site.json", "content/posts/hi.json"]), [{ kind: "post", slug: "hi" }]);
});
test("hero styles keep the photo and can be told apart", () => {
  assert.deepEqual(HERO_STYLES.map((s) => s.name), HERO_STYLE_NAMES);
  let p: Record<string, any> = { sideImage: "/images/a.webp", headline: "Hi" };
  for (const s of [...HERO_STYLES, ...HERO_STYLES].reverse()) {
    p = { ...p, ...heroSettings(s, p) };
    assert.equal(heroStyleOf(p), s.id);
    assert.equal(p.sideImage || p.backgroundImage, "/images/a.webp");
  }
  assert.equal(heroSettings(HERO_STYLES[3], { backgroundImage: "/images/hero.svg" }).backgroundImage, "", "the sample picture isn't a real photo");
});
test("the list of blocks matches the editor", () => {
  assert.deepEqual(readdirSync(new URL("../../builder/puck/blocks", import.meta.url)).map((f) => f.replace(".tsx", "")).sort(), BLOCKS);
});
