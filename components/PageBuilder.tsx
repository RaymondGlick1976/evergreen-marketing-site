"use client";
import { lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { PortalContext, uploadFile } from "@/components/PortalFiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { makeImage, openImage } from "@/lib/image-tools";
import { homeDraft, imageUrl, pageId, postDraft, serviceDraft, siteFrom, type PageData, type PageInfo, type PageKind, type SavedPage } from "@/lib/page-drafts";
import { answerText, filesIn, MAX_FILES, MAX_ITEMS, type FileRef, type PortalData } from "@/lib/portal-fields";
import type { PostMeta } from "@/lib/post-types";

const API = "/client-portal-pages/";
// The block editor is large, so it only loads when a page is opened.
const PageEditor = lazy(() => import("@/components/PageEditor").then((m) => ({ default: m.PageEditor })));

type Row = { id: string; kind: PageKind; name: string; draft?: () => PageData };
const today = () => new Date().toLocaleDateString("en-CA");
const PROBLEMS: Record<string, string> = { conflict: "That page was just made or changed somewhere else. The list is up to date now, so try again.", link: "This link has been replaced. Open the newest link we sent you.", full: "You've reached the most pages we can hold. Remove one first.", page: "That page isn't there any more." };

/** The pages a client can build, and the editor for each. Raymond opens it with the same private link. */
export function PageBuilder({ data, name, onChange }: { data: PortalData; name: string; onChange: (fn: (d: PortalData) => PortalData) => void }) {
  const { portalKey } = useContext(PortalContext);
  const client = portalKey.split(".")[0];
  const [pages, setPages] = useState<PageInfo[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState("");
  const [removing, setRemoving] = useState("");
  const [topic, setTopic] = useState("");
  const [open, setOpen] = useState<{ page: SavedPage; version: string } | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const call = useCallback(async (query: string, init: RequestInit = {}) => {
    const res = await fetch(`${API}${query}`, { ...init, headers: { "x-portal-key": portalKey, "Content-Type": "application/json" } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? "server");
    return body;
  }, [portalKey]);
  const load = useCallback(async () => { setFailed(false); try { setPages((await call("")).pages); } catch { setFailed(true); } }, [call]);
  useEffect(() => { load(); }, [load]);

  const run = async (id: string, job: () => Promise<void>) => {
    opener.current = document.activeElement as HTMLElement | null;
    setWorking(id); setProblem("");
    try { await job(); } catch (e) { setProblem(PROBLEMS[(e as Error).message] ?? "That didn't work. Check your connection and try again."); if (/conflict|page/.test((e as Error).message)) load(); }
    setWorking("");
  };
  const put = useCallback((i: PageInfo) => setPages((all) => [...(all ?? []).filter((p) => p.id !== i.id), i]), []);
  const openPage = (id: string) => run(id, async () => setOpen(await call(`?id=${id}`)));
  const create = (row: Row) => run(row.id, async () => {
    const out = await call(`?id=${row.id}`, { method: "PUT", body: JSON.stringify({ page: { kind: row.kind, title: row.name, data: row.draft!() }, version: null }) });
    put(out.info);
    setOpen(await call(`?id=${row.id}`));
  });
  const remove = (id: string) => run(id, async () => { await call(`?id=${id}`, { method: "DELETE" }); setRemoving(""); setPages((all) => (all ?? []).filter((p) => p.id !== id)); });

  const named = (key: "services" | "blogTopics") => (data.lists[key] ?? []).filter((i) => answerText(i.name));
  const groups: { title: string; intro: string; rows: Row[]; kind: PageKind }[] = [
    { title: "Homepage", kind: "home", intro: "", rows: [{ id: "home", kind: "home", name: "Homepage", draft: () => homeDraft(data, client, name) }] },
    { title: "Service pages", kind: "service", intro: "One for each service. Add services on the Website tab.", rows: named("services").map((s) => ({ id: pageId("service", s.id), kind: "service", name: answerText(s.name), draft: () => serviceDraft(data, client, name, s) })) },
    { title: "Blog posts", kind: "post", intro: "Each post starts with headings and blanks for you to write.", rows: named("blogTopics").map((t) => ({ id: pageId("post", t.id), kind: "post", name: answerText(t.name), draft: () => postDraft(data, client, name, answerText(t.name), answerText(t.detail), today()) })) },
  ];
  // A page stays here after its service or topic is removed from the answers.
  for (const g of groups) for (const p of pages ?? []) if (p.kind === g.kind && !g.rows.some((r) => r.id === p.id)) g.rows.push({ id: p.id, kind: p.kind, name: p.title });

  const topics = data.lists.blogTopics ?? [];
  const addTopic = (e: FormEvent) => {
    e.preventDefault();
    const text = topic.trim();
    if (!text || topics.length >= MAX_ITEMS) return;
    const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    onChange((d) => ({ ...d, lists: { ...d.lists, blogTopics: [...(d.lists.blogTopics ?? []), { id, name: text }] } }));
    setTopic("");
  };

  const photos = useMemo(() => {
    const seen = new Set<string>();
    return filesIn(data).filter((f) => f.type.startsWith("image/") && !seen.has(f.id) && seen.add(f.id)).map((f) => ({ src: imageUrl(client, f.id), label: f.note || f.name }));
  }, [data, client]);
  /** Shrinks a picture like the Images tab does, and keeps it there so it can be used again. */
  const upload = useCallback(async (file: File) => {
    let ref: FileRef;
    try {
      const image = await openImage(file);
      try { ref = await uploadFile(await makeImage(image, file.name, { format: "webp", longest: 2400 }), portalKey, () => {}); } finally { image.close(); }
    } catch (e) { throw new Error((e as Error).message === "type" ? "That couldn't be opened as a picture. Save it as a JPG or PNG and try again." : "That didn't upload. Check your connection and try again."); }
    onChange((d) => { const all = (d.fields.websiteImages ?? []) as FileRef[]; return all.length >= MAX_FILES ? d : { ...d, fields: { ...d.fields, websiteImages: [...all, ref] } }; });
    return { src: imageUrl(client, ref.id), label: ref.name };
  }, [client, onChange, portalKey]);

  const site = useMemo(() => siteFrom(data, client, name), [data, client, name]);
  // Kept as it was when the page opened: a new object would make the editor rebuild its preview.
  const openSite = useRef(site);
  if (!open) openSite.current = site;
  const posts: PostMeta[] = (pages ?? []).filter((p) => p.kind === "post").map((p) => ({ slug: p.slug, title: p.title, date: "", author: "", excerpt: "", featuredImage: "" }));
  const openPosts = useRef(posts);
  if (!open) openPosts.current = posts;

  return (
    <>
      {failed && <div role="alert" className="mt-6 rounded-lg border bg-card p-5"><p className="flex items-center gap-2 font-semibold"><CircleAlert className="h-5 w-5 flex-none" aria-hidden /> We couldn&apos;t load your pages.</p><Button className="mt-4" onClick={load}>Try again</Button></div>}
      {!pages && !failed && <p className="mt-6 flex items-center gap-2" role="status"><LoaderCircle className="h-5 w-5 animate-spin" aria-hidden /> Loading your pages</p>}
      {problem && <p role="alert" className="mt-6 rounded-lg border-2 border-accent bg-card p-4 font-semibold">{problem}</p>}
      {pages && groups.map((g) => (
        <section key={g.kind} aria-labelledby={`h-build-${g.kind}`} className="mt-6 rounded-lg border bg-card p-4 text-card-foreground md:p-7">
          <h2 id={`h-build-${g.kind}`} className="text-xl font-bold md:text-2xl">{g.title}</h2>
          {g.intro && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">{g.intro}</p>}
          {g.rows.length > 0 && (
            <ul className="mt-4 divide-y">
              {g.rows.map((r) => {
                const made = pages.find((p) => p.id === r.id);
                return (
                  <li key={r.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="min-w-0 flex-1 basis-48"><span className="block break-words font-semibold">{made?.title || r.name}</span><span className="block text-sm text-muted-foreground">{!made ? "Not started" : made.toWrite ? `${made.toWrite} ${made.toWrite === 1 ? "part" : "parts"} left to write` : `Saved ${new Date(made.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}</span></span>
                      <span className="flex flex-none gap-2">
                        {made && <Button variant="outline" className="min-h-11 px-3" aria-label={`Remove ${made.title}`} disabled={!!working} onClick={() => setRemoving(r.id)}>Remove</Button>}
                        {made ? <Button className="min-h-11" aria-label={`Edit ${made.title}`} disabled={!!working} onClick={() => openPage(r.id)}>{working === r.id ? "Opening" : "Edit"}</Button>
                          : <Button className="min-h-11" aria-label={`Create ${r.name}`} disabled={!!working} onClick={() => create(r)}>{working === r.id ? "Creating" : "Create"}</Button>}
                      </span>
                    </div>
                    {made && removing === r.id && (
                      <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-md bg-secondary p-3 text-sm">
                        <span>Remove this page and everything you changed on it? This can&apos;t be undone.{r.draft ? " You can create it again from your answers." : ""}</span>
                        <Button size="sm" className="min-h-11" disabled={!!working} onClick={() => remove(r.id)}>Remove</Button>
                        <Button size="sm" className="min-h-11" variant="outline" onClick={() => setRemoving("")}>Keep it</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {g.kind === "post" && (
            <form onSubmit={addTopic} className="mt-4">
              <Label htmlFor="new-post">New blog post title</Label>
              <div className="mt-2 flex flex-wrap gap-2"><Input id="new-post" className="h-11 min-w-0 flex-1 basis-56 text-base md:text-sm" maxLength={200} placeholder="How long does a new roof take?" value={topic} onChange={(e) => setTopic(e.target.value)} /><Button type="submit" variant="outline" className="min-h-11" disabled={!topic.trim() || topics.length >= MAX_ITEMS}>Add post</Button></div>
            </form>
          )}
        </section>
      ))}
      {open && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center gap-2 bg-card" role="status"><LoaderCircle className="h-5 w-5 animate-spin" aria-hidden /> Opening the editor</div>}>
          <PageEditor key={open.page.id} page={open.page} version={open.version} site={openSite.current} posts={openPosts.current} photos={photos} upload={upload} onSaved={put} onClose={() => { setOpen(null); requestAnimationFrame(() => opener.current?.focus()); }} />
        </Suspense>
      )}
    </>
  );
}
