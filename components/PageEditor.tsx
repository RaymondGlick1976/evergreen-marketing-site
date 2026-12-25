"use client";
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Puck, type Config, type Data } from "@puckeditor/core";
import "@puckeditor/core/no-external.css";
import { SeoPanel } from "@/builder/components/SeoPanel";
import { SiteProvider } from "@/builder/components/SiteContext";
import type { SiteSettings } from "@/builder/lib/site-types";
import { fontsHref, themeCss } from "@/builder/lib/themes";
import { config, postConfig } from "@/builder/puck/config";
import { PhotosContext, type Photo } from "@/builder/puck/fields";
import { PostsProvider } from "@/components/PostsContext";
import { PortalContext } from "@/components/PortalFiles";
import type { PageInfo, SavedPage } from "@/lib/page-drafts";
import { postPath, type PostMeta } from "@/lib/post-types";

const PAGES_API = "/client-portal-pages/";
const SAVE_AFTER_MS = 1200;
const RETRY_MS = 10_000;
const STATUS = { saved: "Saved", unsaved: "Saving", saving: "Saving", error: "Not saved yet. Trying again", conflict: "Not saving", link: "Not saving", size: "Not saving" };
type Status = keyof typeof STATUS;
const STOPPED: Partial<Record<Status, string>> = {
  conflict: "This page was changed somewhere else, so we stopped saving here. Copy anything you typed in the last few seconds, then close and open the page again.",
  link: "This link has been replaced, so we can't save here any more. Copy anything you need, then open the newest link we sent you.",
  size: "This page is too big to save. Take out a few blocks and try again.",
};

const titleOf = (page: SavedPage, data: Data) => (page.kind === "post" && String((data.root.props as { title?: string } | undefined)?.title ?? "").trim()) || page.title;

export function PageEditor({ page, version: opened, site, photos, posts, upload, onSaved, onClose }: {
  page: SavedPage; version: string; site: SiteSettings; photos: Photo[]; posts: PostMeta[]; upload: (f: File) => Promise<Photo>; onSaved: (i: PageInfo) => void; onClose: () => void;
}) {
  const { portalKey, busy } = useContext(PortalContext);
  const [status, setStatus] = useState<Status>("saved");
  const latest = useRef<Data>(page.data as Data);
  const saved = useRef(JSON.stringify(page.data));
  const version = useRef(opened);
  const stopped = useRef(false);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const holding = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  /** While there is unsaved work, the portal warns before the browser tab closes. */
  const hold = useCallback((on: boolean) => { if (on !== holding.current) { holding.current = on; busy.current += on ? 1 : -1; } }, [busy]);

  const save = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    while (inFlight.current) await inFlight.current;
    const text = JSON.stringify(latest.current);
    if (text === saved.current) { hold(false); if (!stopped.current) setStatus("saved"); return true; }
    if (stopped.current) return false;
    setStatus("saving");
    const run = (async () => {
      try {
        const res = await fetch(`${PAGES_API}?id=${page.id}`, { method: "PUT", headers: { "x-portal-key": portalKey, "Content-Type": "application/json" }, body: JSON.stringify({ page: { kind: page.kind, title: titleOf(page, latest.current), data: latest.current }, version: version.current }) });
        if (res.status === 413) { setStatus("size"); return false; }
        if (res.status === 409 || res.status === 401) { stopped.current = true; setStatus(res.status === 409 ? "conflict" : "link"); return false; }
        if (!res.ok) throw new Error(String(res.status));
        const out = await res.json();
        version.current = out.version;
        saved.current = text;
        onSaved(out.info);
        const more = JSON.stringify(latest.current) !== text;
        setStatus(more ? "unsaved" : "saved");
        hold(more);
        return !more;
      } catch {
        setStatus("error");
        clearTimeout(timer.current);
        timer.current = setTimeout(() => save(), RETRY_MS);
        return false;
      }
    })();
    inFlight.current = run;
    const ok = await run;
    inFlight.current = null;
    return ok;
  }, [hold, onSaved, page, portalKey]);

  const change = useCallback((data: Data) => {
    latest.current = data;
    if (JSON.stringify(data) === saved.current) return;
    hold(true);
    if (stopped.current) return;
    setStatus("unsaved");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(), SAVE_AFTER_MS);
  }, [hold, save]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    box.current?.focus();
    const hidden = () => { if (document.visibilityState === "hidden") save(); };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.body.style.overflow = ""; document.removeEventListener("visibilitychange", hidden); clearTimeout(timer.current); hold(false); };
  }, [hold, save]);

  const [leaving, setLeaving] = useState(false);
  const done = async () => { if (await save()) onClose(); else setLeaving(true); };

  // Puck rebuilds the whole preview when these change, so they stay the same for as long as the page is open.
  const overrides = useMemo(() => {
    const fonts = fontsHref(site.theme);
    return {
      headerActions: () => <>{page.kind !== "post" && <SeoPanel slug={page.slug} />}</>,
      // The page's own colors and fonts, only inside the preview, so the portal around it keeps Evergreen's.
      iframe: ({ children }: { children: ReactNode }) => <>{fonts && <link rel="stylesheet" href={fonts} />}<style dangerouslySetInnerHTML={{ __html: themeCss(site.theme) }} />{children}</>,
    };
  }, [page, site]);
  const pictures = useMemo(() => ({ photos, upload }), [photos, upload]);

  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label={`Editing ${page.title}`} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-white outline-none">
      <div className="flex min-h-14 flex-none items-center justify-between gap-3 border-b bg-card px-3 text-card-foreground md:px-4">
        <p className="min-w-0 truncate font-semibold">{page.title}</p>
        <div className="flex flex-none items-center gap-3 text-sm">
          <span role="status">{STATUS[status]}</span>
          <button type="button" className="min-h-11 rounded-md bg-primary px-4 font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={done}>Done</button>
        </div>
      </div>
      {(STOPPED[status] || leaving) && (
        <div role="alert" className="flex-none border-b-2 border-accent bg-card p-3 text-sm md:px-4">
          <p>{STOPPED[status] ?? "Your last changes aren't saved yet. Check your connection and give it a moment."}</p>
          {leaving && <p className="mt-2 flex flex-wrap gap-4"><button type="button" className="min-h-11 font-semibold underline" onClick={onClose}>Close without the last changes</button><button type="button" className="min-h-11 font-semibold underline" onClick={() => setLeaving(false)}>Keep it open</button></p>}
        </div>
      )}
      <div className="page-editor min-h-0 flex-1">
        <SiteProvider value={site}>
          <PostsProvider value={posts}>
            <PhotosContext.Provider value={pictures}>
              <Puck config={(page.kind === "post" ? postConfig : config) as Config} data={page.data as Data} height="100%" headerTitle={page.kind === "home" ? "Homepage" : page.kind === "post" ? "Blog post" : "Service page"} headerPath={page.kind === "home" ? "/" : page.kind === "post" ? postPath(page.slug) : `/${page.slug}/`} overrides={overrides} onChange={change} />
            </PhotosContext.Provider>
          </PostsProvider>
        </SiteProvider>
      </div>
    </div>
  );
}
