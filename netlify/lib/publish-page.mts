// Moves pages between the portal's page builder and the client's website.
import { BLOCKS, cleanPage, fullImages, livePages, shortImages, sitePath, swapText, type LivePage, type PageKind, type SavedPage } from "../../lib/page-drafts.ts";
import { filesIn } from "../../lib/portal-fields.ts";
import { mergeSite, type SiteSettings } from "../../builder/lib/site-types.ts";
import { readFile, type ClientRecord, type FileStore } from "./portal-store.mts";
import { blobSha, readText, type SiteLink, type SiteRepo, type Snapshot } from "./site-repo.mts";

/** A reason the client can act on. `detail` goes to the page with it. */
export class PublishError extends Error {
  status: number;
  detail: object;
  constructor(code: string, status = 422, detail: object = {}) { super(code); this.status = status; this.detail = detail; }
}
export type Website = { url: string; settings: SiteSettings; pages: LivePage[]; /** The editor's blocks that this website has. */ blocks: string[] };

async function settingsOf(repo: SiteRepo, site: SiteLink, snap: Snapshot): Promise<SiteSettings> {
  const text = await readText(repo, site, snap, "content/site.json");
  if (!text) throw new Error("The website has no content/site.json");
  return mergeSite(JSON.parse(text));
}
const urlOf = (s: SiteSettings) => (/^https:\/\/[^\s/]+/.exec(s.business.url ?? "")?.[0] ?? "");

const hasBlock = (config: string | null, type: string) => new RegExp(`\\b${type}\\b`).test(config ?? "");

export async function website(repo: SiteRepo, site: SiteLink): Promise<Website> {
  const snap = await repo.snapshot(site);
  const [settings, config] = await Promise.all([settingsOf(repo, site, snap), readText(repo, site, snap, "puck/config.tsx")]);
  return { blocks: BLOCKS.filter((t) => hasBlock(config, t)), url: urlOf(settings), settings: fullImages(settings, urlOf(settings)), pages: livePages(snap.files.keys()) };
}

/** Copies a page off the website, ready to edit. */
export async function loadPage(repo: SiteRepo, site: SiteLink, id: string, kind: PageKind, slug: string, now: Date): Promise<SavedPage> {
  const snap = await repo.snapshot(site);
  const path = kind === "home" ? "content/pages/home.json" : sitePath(kind, slug);
  const text = path && (await readText(repo, site, snap, path));
  if (!path || !text) throw new PublishError("page", 404);
  const data = JSON.parse(text);
  // Anything the editor can't show would be lost on the next save, so leave those pages alone.
  const blocks = [...new Set(((data.content ?? []) as { type: string }[]).map((b) => b.type).filter((t) => !BLOCKS.includes(t)))];
  if (blocks.length || Object.keys(data.zones ?? {}).length) throw new PublishError("cant-edit", 422, { blocks });
  const words = slug.replace(/-/g, " ");
  const title = kind === "home" ? "Homepage" : (kind === "post" && data.root?.props?.title) || words[0].toUpperCase() + words.slice(1);
  const page = cleanPage({ kind, title, data: fullImages(data, urlOf(await settingsOf(repo, site, snap))) });
  if (!page) throw new PublishError("cant-edit", 422, { blocks: [] });
  const at = now.toISOString();
  return { id, ...page, slug: kind === "home" ? "home" : slug, updatedAt: at, toWrite: 0, live: { path, sha: snap.files.get(path)!, at } };
}

const encode = (v: object) => new TextEncoder().encode(`${JSON.stringify(v, null, 2)}\n`);
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const BLOG = { root: { props: { title: "Blog", description: "" } }, zones: {}, content: [
  { type: "Hero", props: { id: "Hero-blog", eyebrow: "", headline: "Our blog", subheadline: "", primaryCtaLabel: "", primaryCtaHref: "", secondaryCtaLabel: "", secondaryCtaHref: "", backgroundImage: "", sideImage: "", sideImageAlt: "", slides: [], overlay: "medium", tone: "dark", layout: "framed", blend: "off", align: "left", badges: [] } },
  { type: "BlogList", props: { id: "BlogList-blog", heading: "", intro: "", columns: 3, limit: 0, background: "white" } },
  { type: "Footer", props: { id: "Footer-blog" } },
] };

/** Puts a page and its pictures on the website in one change. `replace` is the version the client agreed to write over. */
export async function publishPage(repo: SiteRepo, site: SiteLink, files: FileStore, record: ClientRecord, page: SavedPage, replace: unknown): Promise<{ live: NonNullable<SavedPage["live"]>; url: string }> {
  if (page.toWrite) throw new PublishError("write");
  const path = page.live?.path ?? sitePath(page.kind, page.slug);
  if (!path) throw new PublishError("address");
  // If someone else saves the website in between, start again from the newest version.
  for (let attempt = 0; attempt < 3; attempt++) {
    const snap = await repo.snapshot(site);
    const now = snap.files.get(path);
    if (now && now !== page.live?.sha && now !== replace) throw new PublishError("live", 409, { sha: now });
    const [settings, config] = await Promise.all([settingsOf(repo, site, snap), readText(repo, site, snap, "puck/config.tsx")]);
    const url = urlOf(settings);
    const addBlog = page.kind === "post" && !snap.files.has("content/pages/blog.json");
    const used = new Set([...page.data.content, ...(addBlog ? BLOG.content : [])].map((b) => b.type));
    const missing = [...used].filter((t) => !hasBlock(config, t));
    if (missing.length) throw new PublishError("blocks", 422, { blocks: missing });

    const ids = [...new Set([...JSON.stringify(page.data).matchAll(new RegExp(`/client-portal-image/${record.id}/([0-9a-f]{32})`, "g"))].map((m) => m[1]))];
    const names = new Map(filesIn(record.data).map((f) => [f.id, f.name]));
    const photos = await Promise.all(ids.map(async (id) => {
      const meta = await files.meta(record.id, id);
      if (!meta || !EXT[meta.type]) throw new PublishError("photo");
      const base = (names.get(id) ?? meta.name).replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "") || "photo";
      const at = `/images/uploads/${base}-${id.slice(0, 8)}.${EXT[meta.type]}`;
      const have = snap.files.has(`public${at}`);
      const bytes = have ? null : (await readFile(files, record.id, id))?.bytes;
      if (!have && !bytes) throw new PublishError("photo");
      return { from: `/client-portal-image/${record.id}/${id}`, at, bytes };
    }));

    const data = encode({ ...shortImages(swapText(page.data, new Map(photos.map((p) => [p.from, p.at]))), url), zones: {} });
    const sha = blobSha(data);
    const changes = [
      ...(sha === now ? [] : [{ path, bytes: data }]),
      ...photos.flatMap((p) => (p.bytes ? [{ path: `public${p.at}`, bytes: p.bytes }] : [])),
      ...(addBlog ? [{ path: "content/pages/blog.json", bytes: encode(BLOG) }] : []),
    ];
    if (!changes.length || (await repo.commit(site, snap, changes, `Publish ${page.title} from the client portal`))) return { live: { path, sha, at: page.updatedAt }, url };
  }
  throw new PublishError("busy", 409);
}
