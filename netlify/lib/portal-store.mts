// Where client portal answers are kept: one record per client in Netlify Blobs.
import { randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";
import type { SavedPage } from "../../lib/page-drafts.ts";
import { cleanData, filesIn, type PortalData } from "../../lib/portal-fields.ts";
import type { SiteLink } from "./site-repo.mts";
import { same } from "./admin-login.mts";

export type ClientRecord = {
  id: string;
  /** The private half of the client's link. Changing it turns the old link off. */
  secret: string;
  name: string;
  createdAt: string;
  updatedAt?: string;
  finishedAt?: string;
  data: PortalData;
  /** The client's website, once Raymond connects it. */
  site?: SiteLink;
};
export type Saved = { record: ClientRecord; version: string };

export interface PortalStore {
  get(id: string): Promise<Saved | null>;
  /** Writes only if nobody else has since `version` was read (null = must be new). Returns the new version, or null if it lost. */
  put(record: ClientRecord, version: string | null): Promise<string | null>;
  list(): Promise<ClientRecord[]>;
}

export type FileMeta = { name: string; type: string; size: number; parts: number };
/** Uploads, kept in pieces. Each belongs to one client, so another client's key can't reach it. */
export interface FileStore {
  meta(client: string, file: string): Promise<FileMeta | null>;
  finish(client: string, file: string, meta: FileMeta): Promise<void>;
  putPart(client: string, file: string, part: number, bytes: ArrayBuffer): Promise<void>;
  part(client: string, file: string, part: number): Promise<ArrayBuffer | null>;
  count(client: string): Promise<number>;
  remove(client: string, file: string): Promise<void>;
}

/** Pages made in the portal's page builder. */
export interface PageStore {
  get(client: string, page: string): Promise<{ page: SavedPage; version: string } | null>;
  /** Same rule as PortalStore.put. */
  put(client: string, page: SavedPage, version: string | null): Promise<string | null>;
  list(client: string): Promise<SavedPage[]>;
  remove(client: string, page: string): Promise<void>;
}

/** Previews get their own store, so testing never touches real clients. */
export function portalStore(isProduction: boolean): PortalStore {
  const store = getStore({ name: isProduction ? "client-portal" : "client-portal-preview", consistency: "strong" });
  const key = (id: string) => `client/${id}`;
  return {
    async get(id) {
      const found = await store.getWithMetadata(key(id), { type: "json" });
      return found?.etag ? { record: found.data as ClientRecord, version: found.etag } : null;
    },
    async put(record, version) {
      const done = await store.setJSON(key(record.id), record, version === null ? { onlyIfNew: true } : { onlyIfMatch: version });
      if (!done.modified) return null;
      if (!done.etag) throw new Error("Saved without a version");
      return done.etag;
    },
    async list() {
      const { blobs } = await store.list({ prefix: "client/" });
      const all = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" }) as Promise<ClientRecord | null>));
      return all.filter((r) => r !== null);
    },
  };
}

export function fileStore(isProduction: boolean): FileStore {
  const store = getStore({ name: isProduction ? "client-portal-files" : "client-portal-files-preview", consistency: "strong" });
  const dir = (client: string, file: string) => `part/${client}/${file}/`;
  const meta = (client: string, file = "") => `meta/${client}/${file}`;
  return {
    meta: async (c, f) => (await store.get(meta(c, f), { type: "json" })) as FileMeta | null,
    finish: async (c, f, m) => { await store.setJSON(meta(c, f), m); },
    putPart: async (c, f, n, bytes) => { await store.set(`${dir(c, f)}${n}`, bytes); },
    part: (c, f, n) => store.get(`${dir(c, f)}${n}`, { type: "arrayBuffer" }),
    count: async (c) => (await store.list({ prefix: meta(c) })).blobs.length,
    async remove(c, f) {
      await store.delete(meta(c, f));
      for (const b of (await store.list({ prefix: dir(c, f) })).blobs) await store.delete(b.key);
    },
  };
}

/** A finished upload in one piece, or null when there is no such file. */
export async function readFile(files: FileStore, client: string, file: string): Promise<{ meta: FileMeta; bytes: Uint8Array } | null> {
  const meta = await files.meta(client, file);
  if (!meta) return null;
  const parts = await Promise.all(Array.from({ length: meta.parts }, (_, n) => files.part(client, file, n)));
  if (parts.some((p) => !p)) return null;
  return { meta, bytes: new Uint8Array(Buffer.concat(parts.map((p) => new Uint8Array(p!)))) };
}

/** Streams a finished upload back, or null when there is no such file. */
export async function sendFile(files: FileStore, client: string, file: string, name?: string | null): Promise<Response | null> {
  const meta = await files.meta(client, file);
  if (!meta) return null;
  let n = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(c) {
      if (n >= meta.parts) return c.close();
      const bytes = await files.part(client, file, n++);
      if (!bytes) return c.error(new Error("Missing part of a file"));
      c.enqueue(new Uint8Array(bytes));
    },
  });
  return new Response(body, { headers: {
    "Content-Type": meta.type, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex",
    "Content-Disposition": `${/^(image|video)\//.test(meta.type) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent((name || meta.name).slice(0, 200).toWellFormed()).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
  } });
}

export function pageStore(isProduction: boolean): PageStore {
  const store = getStore({ name: isProduction ? "client-portal-pages" : "client-portal-pages-preview", consistency: "strong" });
  const key = (client: string, page = "") => `page/${client}/${page}`;
  return {
    async get(c, p) {
      const found = await store.getWithMetadata(key(c, p), { type: "json" });
      return found?.etag ? { page: found.data as SavedPage, version: found.etag } : null;
    },
    async put(c, page, version) {
      const done = await store.setJSON(key(c, page.id), page, version === null ? { onlyIfNew: true } : { onlyIfMatch: version });
      if (!done.modified) return null;
      if (!done.etag) throw new Error("Saved without a version");
      return done.etag;
    },
    async list(c) {
      const { blobs } = await store.list({ prefix: key(c) });
      return (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" }) as Promise<SavedPage | null>))).filter((p) => p !== null);
    },
    remove: (c, p) => store.delete(key(c, p)),
  };
}

/** Deletes uploads that an earlier version of the answers used and the saved one doesn't, unless a page still shows them. */
export async function dropUnused(files: FileStore, pages: PageStore, client: string, before: PortalData, after: PortalData) {
  const kept = new Set(filesIn(after).map((f) => f.id));
  const gone = filesIn(before).filter((f) => !kept.has(f.id));
  if (!gone.length) return;
  const onPages = JSON.stringify(await pages.list(client));
  for (const f of gone) if (!onPages.includes(f.id)) await files.remove(client, f.id);
}

const newSecret = () => randomBytes(24).toString("base64url");
export const clientKey = (r: ClientRecord) => `${r.id}.${r.secret}`;
/** The key sits after #, which browsers never send to a server, so it stays out of logs. */
export const clientLink = (origin: string, r: ClientRecord) => `${origin}/client-portal/#${clientKey(r)}`;

export function newClient(name: string, now = new Date()): ClientRecord {
  return { id: randomBytes(6).toString("hex"), secret: newSecret(), name, createdAt: now.toISOString(), data: cleanData({ fields: { businessName: name } }) };
}
export const withNewLink = (r: ClientRecord): ClientRecord => ({ ...r, secret: newSecret() });

export async function findByKey(store: PortalStore, key: string): Promise<Saved | null> {
  const m = /^([0-9a-f]{12})\.([\w-]{32})$/.exec(key);
  const found = m && (await store.get(m[1]));
  return found && same(found.record.secret, m[2]) ? found : null;
}
