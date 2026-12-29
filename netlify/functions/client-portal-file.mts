// /client-portal-file/ : uploads for /client-portal/, sent in pieces and read back with the client's private key.
import type { Config, Context } from "@netlify/functions";
import { FILE_ID, FILE_PART_BYTES, FILE_TYPES, MAX_FILE_BYTES } from "../../lib/portal-fields.ts";
import { fileStore, findByKey, portalStore, sendFile, type FileStore, type PortalStore } from "../lib/portal-store.mts";

export const MAX_CLIENT_FILES = 600;
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** What the file really is, from its first bytes. Its name only matters for spreadsheets, which have no mark of their own. */
export function sniff(bytes: ArrayBuffer, name = ""): string | null {
  const s = Buffer.from(bytes.slice(0, 12)).toString("latin1");
  if (s.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (s.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (/^GIF8[79]a/.test(s)) return "image/gif";
  if (s.startsWith("RIFF") && s.slice(8) === "WEBP") return "image/webp";
  if (s.startsWith("%PDF-")) return "application/pdf";
  if (s.slice(4, 8) === "ftyp") return s.slice(8) === "qt  " ? "video/quicktime" : /^(isom|iso\d|mp4\d|avc1|M4V |dash|MSNV)/.test(s.slice(8)) ? "video/mp4" : null;
  if (/\.xlsx$/i.test(name) && s.startsWith("PK\x03\x04")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (/\.csv$/i.test(name) && !new Uint8Array(bytes).includes(0)) return "text/csv";
  return null;
}

export async function handle(req: Request, store: PortalStore, files: FileStore): Promise<Response> {
  try {
    const found = await findByKey(store, req.headers.get("x-portal-key") ?? "");
    if (!found) return json({ error: "link" }, 401);
    const client = found.record.id;
    const q = new URL(req.url).searchParams;
    const id = q.get("id") ?? "";
    if (!FILE_ID.test(id)) return json({ error: "file" }, 400);
    if (req.method === "GET") return (await sendFile(files, client, id)) ?? json({ error: "file" }, 404);

    const part = Number(q.get("part")), size = Number(q.get("size"));
    if (!Number.isInteger(size) || size < 1 || size > MAX_FILE_BYTES) return json({ error: "size" }, 413);
    const named = (q.get("name") ?? "").replace(/[\u0000-\u001f\u007f/\\]/g, " ").trim();
    const parts = Math.ceil(size / FILE_PART_BYTES);
    if (!Number.isInteger(part) || part < 0 || part >= parts) return json({ error: "part" }, 400);
    if (await files.meta(client, id)) return json({ error: "exists" }, 409);
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength !== (part === parts - 1 ? size - part * FILE_PART_BYTES : FILE_PART_BYTES)) return json({ error: "part" }, 400);

    if (part === 0) {
      if (!sniff(bytes, named)) return json({ error: "type" }, 415);
      if ((await files.count(client)) >= MAX_CLIENT_FILES) return json({ error: "full" }, 409);
    }
    await files.putPart(client, id, part, bytes);
    if (part < parts - 1) return json({ ok: true });

    // The last piece: check the rest are there before calling it a file.
    const first = part === 0 ? bytes : await files.part(client, id, 0);
    for (let n = 1; n < part; n++) if (!(await files.part(client, id, n))) return json({ error: "part" }, 400);
    const type = first && sniff(first, named);
    if (!type) return json({ error: "part" }, 400);
    const name = named.slice(0, 200) || `Upload.${FILE_TYPES[type].toLowerCase()}`;
    await files.finish(client, id, { name, type, size, parts });
    return json({ file: { id, name, type, size } });
  } catch (e) {
    console.error("[client-portal-file]", (e as Error).message);
    return json({ error: "server" }, 500);
  }
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, portalStore(isProduction), fileStore(isProduction));
};

export const config: Config = {
  path: ["/client-portal-file", "/client-portal-file/"],
  method: ["GET", "PUT"],
  rateLimit: { windowLimit: 300, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
