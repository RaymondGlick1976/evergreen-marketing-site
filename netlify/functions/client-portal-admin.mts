// /client-portal-admin/ : Raymond adds clients, copies their private links and reads their answers.
import type { Config, Context } from "@netlify/functions";
import { answerText, FILE_ID, sectionStarted, TABS, type Answer, type Field, type FileRef } from "../../lib/portal-fields.ts";
import { PAGE_ID, type SavedPage } from "../../lib/page-drafts.ts";
import { adminGate, backTo } from "../lib/admin-login.mts";
import { esc, page } from "../lib/page.mts";
import { clientLink, fileStore, newClient, pageStore, portalStore, sendFile, withNewLink, type ClientRecord, type FileStore, type PageStore, type PortalStore } from "../lib/portal-store.mts";

const PATH = "/client-portal-admin/";
const TITLE = "Client portal";
const viewPath = (id: string) => `${PATH}?client=${id}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" });
const multiline = (s: string) => esc(s).replaceAll("\n", "<br>");
const status = (r: ClientRecord) => r.finishedAt ? `Finished ${day(r.finishedAt)}${r.updatedAt && r.updatedAt > r.finishedAt ? `, changed ${day(r.updatedAt)}` : ""}` : r.updatedAt ? `Last saved ${day(r.updatedAt)}` : "Not started";

function show(r: ClientRecord, f: Field, v: Answer | undefined): string {
  if (f.kind === "files") return ((v as FileRef[] | undefined) ?? []).map((x) => {
    const src = `${viewPath(r.id)}&amp;file=${x.id}&amp;as=${encodeURIComponent(x.name.toWellFormed())}`; // Renaming changes the answers, not the stored file.
    return `<a href="${src}" target="_blank" rel="noopener">${x.type.startsWith("image/") ? `<img src="${src}" alt="" loading="lazy" style="display:block;max-width:100%;max-height:14rem;margin-top:.5rem">` : ""}${esc(x.name)}</a>${x.note ? `<br>${esc(x.note)}` : ""}`;
  }).join("<br>");
  const text = answerText(v);
  return f.kind === "url" && /^https?:\/\/\S+$/i.test(text) ? `<a href="${esc(text)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : multiline(text);
}

function answers(r: ClientRecord): string {
  return TABS.filter((t) => !t.start && !t.builder).map((t) => {
    const body = t.sections.filter((s) => sectionStarted(s, r.data)).map((s) => {
      const lines = (from: Record<string, unknown>, skip = "") => s.fields.filter((f) => f.key !== skip && answerText(from[f.key] as Answer)).map((f) => `<p><span class="small">${esc(f.label)}</span><br>${show(r, f, from[f.key] as Answer)}</p>`).join("");
      if (!s.list) return `<h3>${esc(s.title)}</h3>${lines(r.data.fields)}`;
      const items = (r.data.lists[s.list] ?? []).map((i) => ({ name: answerText(i[s.nameKey]), rest: lines(i, s.nameKey) })).filter((i) => i.name || i.rest);
      return `<h3>${esc(s.title)}</h3><ul class="rows">${items.map((i) => `<li><strong>${esc(i.name || "No name yet")}</strong>${i.rest}</li>`).join("")}</ul>`;
    }).join("");
    return `<h2>${esc(t.label)}</h2>${body || "<p>Nothing yet.</p>"}`;
  }).join("");
}

const pageList = (id: string, all: SavedPage[]) => all.length
  ? `<ul class="rows">${all.map((p) => `<li><strong>${esc(p.title)}</strong><br><span class="small">${{ home: "Homepage", service: "Service page", post: "Blog post" }[p.kind]}, saved ${day(p.updatedAt)}${p.toWrite ? `, ${p.toWrite} to write` : ""}</span><br><a href="${viewPath(id)}&amp;page=${p.id}">Download for the website editor</a></li>`).join("")}</ul><p class="small">To change a page, open the private link above and go to Page builder.</p>`
  : "<p>None yet.</p>";

const linkBox = (link: string) => `<p><label>Private link<input readonly value="${esc(link)}" onfocus="this.select()"></label></p>
<button class="btn" type="button" onclick="navigator.clipboard.writeText(this.previousElementSibling.querySelector('input').value).then(()=>{this.textContent='Copied'})">Copy link</button>`;

const notFound = () => page(TITLE, `<h1>We couldn't find that client</h1><p><a href="${PATH}">See all clients</a></p>`, 404);

export async function handle(req: Request, passcode: string | undefined, store: PortalStore, files: FileStore, pages: PageStore, now = Date.now()): Promise<Response> {
  const data = req.method === "POST" ? await req.formData() : null;
  const stop = adminGate({ title: TITLE, path: PATH, name: "client-portal-admin" }, req, passcode, data, now);
  if (stop) return stop;
  const { origin, searchParams } = new URL(req.url);

  if (data?.get("do") === "add") {
    const name = String(data.get("name") ?? "").trim().slice(0, 120);
    if (!name) return page(TITLE, `<h1>Please enter a business name</h1><p><a href="${PATH}">Go back</a></p>`, 400);
    const client = newClient(name, new Date(now));
    if (!(await store.put(client, null))) throw new Error("Client id already used");
    return backTo(viewPath(client.id));
  }
  if (data?.get("do") === "new-link") {
    const id = String(data.get("client") ?? "");
    // The client may be saving at the same moment, so try again with their newest answers.
    for (let i = 0; i < 5; i++) {
      const found = await store.get(id);
      if (!found) return notFound();
      if (await store.put(withNewLink(found.record), found.version)) return backTo(viewPath(id));
    }
    return page(TITLE, `<h1>The client is saving right now</h1><p>The old link still works. <a href="${viewPath(encodeURIComponent(id))}">Go back and try again</a>.</p>`, 409);
  }

  const id = searchParams.get("client");
  if (id !== null) {
    const r = /^[0-9a-f]{12}$/.test(id) ? (await store.get(id))?.record : undefined;
    if (!r) return notFound();
    const file = searchParams.get("file");
    if (file !== null) return (FILE_ID.test(file) && (await sendFile(files, id, file, searchParams.get("as")))) || page(TITLE, `<h1>We couldn't find that file</h1>`, 404);
    const wanted = searchParams.get("page");
    if (wanted !== null) {
      const found = PAGE_ID.test(wanted) ? await pages.get(id, wanted) : null;
      if (!found) return page(TITLE, `<h1>We couldn't find that page</h1>`, 404);
      return new Response(JSON.stringify(found.page.data, null, 2), { headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", "Content-Disposition": `attachment; filename="${found.page.slug}.json"` } });
    }
    if (searchParams.get("format") === "json") {
      const { secret: _, ...rest } = r;
      return new Response(JSON.stringify(rest, null, 2), { headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", "Content-Disposition": `attachment; filename="client-${id}.json"` } });
    }
    return page(r.name, `<p><a href="${PATH}">All clients</a></p><h1>${esc(r.name)}</h1><p>${status(r)}</p>
${linkBox(clientLink(origin, r))}<p class="small">Anyone with this link can see and change the answers. Send it only to the client.</p>
${answers(r)}
<h2>Pages they built</h2>${pageList(id, (await pages.list(id)).sort((a, b) => a.title.localeCompare(b.title)))}
<h2>Tools</h2><p><a href="${viewPath(id)}&amp;format=json">Download the answers as a file</a></p>
<form method="post" action="${PATH}"><input type="hidden" name="client" value="${id}"><p>If the link reached the wrong person, make a new one. The old link stops working and the answers are kept.</p><button class="link" name="do" value="new-link">Make a new link</button></form>`);
  }

  const all = (await store.list()).sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt));
  const rows = all.map((r) => `<li><a href="${viewPath(r.id)}"><strong>${esc(r.name)}</strong></a><br><span class="small">${status(r)}</span></li>`).join("");
  return page(TITLE, `<h1>Client portal</h1><p>Add a client to get a private link. They use it to fill in their information, and can come back to it any time.</p>
<form method="post" action="${PATH}"><p><label>Business name<input name="name" required maxlength="120"></label></p><button class="btn" name="do" value="add">Add client</button></form>
<h2>Clients</h2>${rows ? `<ul class="rows">${rows}</ul>` : "<p>None yet.</p>"}
<form method="post" action="${PATH}"><button class="link" name="do" value="logout">Sign out</button></form>`);
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  try { return await handle(req, Netlify.env.get("ADMIN_PASSCODE"), portalStore(isProduction), fileStore(isProduction), pageStore(isProduction)); }
  catch (e) { console.error("[client-portal-admin]", (e as Error).message); return page(TITLE, `<h1>Something went wrong</h1><p>Nothing was changed. Please try again in a minute.</p>`, 500); }
};

export const config: Config = {
  path: ["/client-portal-admin", "/client-portal-admin/"],
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 300, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
