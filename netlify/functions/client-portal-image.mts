// /client-portal-image/<client>/<file> : a client's pictures, for the pages they build. A page can't send the private key,
// so the file's own 32 random characters are what keeps it private. Pictures only; everything else needs the key.
import type { Config, Context } from "@netlify/functions";
import { FILE_ID } from "../../lib/portal-fields.ts";
import { fileStore, sendFile, type FileStore } from "../lib/portal-store.mts";

const none = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

export async function handle(client: string, file: string, files: FileStore): Promise<Response> {
  try {
    if (!/^[0-9a-f]{12}$/.test(client) || !FILE_ID.test(file)) return none();
    const res = await sendFile(files, client, file);
    return res?.headers.get("Content-Type")?.startsWith("image/") ? res : none();
  } catch (e) {
    console.error("[client-portal-image]", (e as Error).message);
    return none();
  }
}

export default async (_: Request, context: Context) => handle(context.params.client, context.params.file, fileStore(context.deploy.context === "production"));

export const config: Config = { path: "/client-portal-image/:client/:file", method: "GET" };
