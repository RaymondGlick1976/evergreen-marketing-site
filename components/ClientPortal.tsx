"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, CircleAlert, LoaderCircle, Plus } from "lucide-react";
import { PageBuilder } from "@/components/PageBuilder";
import { FilesInput, PortalContext } from "@/components/PortalFiles";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { answerText, DAYS, MAX_ITEMS, maxLength, progress, suggestedPages, TABS, unusedIdeas, type Answer, type DayHours, type Field, type FileRef, type Item, type ListKey, type ListSection, type PortalData } from "@/lib/portal-fields";

const API = "/client-portal-data/";
const SAVE_AFTER_MS = 1200;
const RETRY_MS = 10_000;

type Status = "saved" | "unsaved" | "saving" | "error" | "conflict" | "link";
type Loaded = { name: string; data: PortalData; version: string; finishedAt: string | null };

export function ClientPortal({ siteName, supportEmail }: { siteName: string; supportEmail: string }) {
  const [state, setState] = useState<"loading" | "no-link" | "bad-link" | "failed" | "ready">("loading");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = useRef("");

  const load = useCallback(async () => {
    setState("loading");
    key.current = decodeURIComponent(window.location.hash.slice(1));
    if (!key.current) return setState("no-link");
    try {
      const res = await fetch(API, { headers: { "x-portal-key": key.current } });
      if (res.status === 401) return setState("bad-link");
      if (!res.ok) return setState("failed");
      setLoaded(await res.json());
      setState("ready");
    } catch { setState("failed"); }
  }, []);

  useEffect(() => {
    load();
    const reload = () => window.location.reload();
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, [load]);

  const mail = <a className="font-semibold text-primary underline" href={`mailto:${supportEmail}`}>{supportEmail}</a>;
  return (
    <div className="min-h-screen bg-secondary text-secondary-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 md:px-8">
          <a href="/" className="font-[family-name:var(--site-font-heading)] text-lg font-bold">{siteName}</a>
        </div>
      </header>
      {state === "ready" && loaded ? (
        <Portal loaded={loaded} portalKey={key.current} mail={mail} />
      ) : (
        <main className="mx-auto max-w-xl px-4 py-16" aria-live="polite">
          {state === "loading" && <p className="flex items-center gap-2"><LoaderCircle className="h-5 w-5 animate-spin" aria-hidden /> Opening your portal</p>}
          {state === "no-link" && <Message title="Client portal">Open this page with the private link we sent you. Can&apos;t find it? Email {mail} and we&apos;ll send it again.</Message>}
          {state === "bad-link" && <Message title="This link doesn't work">It may be missing a few characters, or we may have sent you a newer one. Email {mail} and we&apos;ll send it again.</Message>}
          {state === "failed" && <Message title="We couldn't open your portal">Check your connection and try again. Your saved answers are safe.<Button className="mt-6 block" onClick={load}>Try again</Button></Message>}
        </main>
      )}
    </div>
  );
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return <div className="rounded-lg border bg-card p-6"><h1 className="text-2xl font-bold">{title}</h1><div className="mt-3 leading-relaxed">{children}</div></div>;
}

function Portal({ loaded, portalKey, mail }: { loaded: Loaded; portalKey: string; mail: ReactNode }) {
  const [data, setData] = useState(loaded.data);
  const [status, setStatus] = useState<Status>("saved");
  const [finishedAt, setFinishedAt] = useState(loaded.finishedAt);
  const [finishing, setFinishing] = useState(false);
  const [tab, setTab] = useState(TABS[0].id);
  // A tab is built when it's first opened, then kept so uploads carry on in the background.
  const [opened, setOpened] = useState([TABS[0].id]);
  const latest = useRef(loaded.data);
  const version = useRef(loaded.version);
  const dirty = useRef(false);
  const stopped = useRef(false);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const uploads = useRef(0);
  const shared = useMemo(() => ({ portalKey, busy: uploads }), [portalKey]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Saves everything typed so far. One request at a time, so saves never race each other. */
  const save = useCallback(async (finish = false): Promise<boolean> => {
    clearTimeout(timer.current);
    while (inFlight.current) await inFlight.current;
    if (stopped.current) return false;
    if (!dirty.current && !finish) return true;
    dirty.current = false;
    setStatus("saving");
    const run = (async () => {
      try {
        const res = await fetch(API, { method: "PUT", headers: { "x-portal-key": portalKey, "Content-Type": "application/json" }, body: JSON.stringify({ data: latest.current, version: version.current, finish }) });
        if (res.status === 409 || res.status === 401) {
          stopped.current = true; dirty.current = true;
          setStatus(res.status === 409 ? "conflict" : "link");
          return false;
        }
        if (!res.ok) throw new Error(String(res.status));
        const out = await res.json();
        version.current = out.version;
        setFinishedAt(out.finishedAt);
        setStatus(dirty.current ? "unsaved" : "saved");
        return true;
      } catch {
        dirty.current = true;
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
  }, [portalKey]);

  const change = useCallback((fn: (d: PortalData) => PortalData) => {
    latest.current = fn(latest.current);
    setData(latest.current);
    dirty.current = true;
    if (stopped.current) return;
    setStatus("unsaved");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(), SAVE_AFTER_MS);
  }, [save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current || inFlight.current || uploads.current) e.preventDefault(); };
    const hidden = () => { if (document.visibilityState === "hidden") save(); };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", hidden); clearTimeout(timer.current); };
  }, [save]);

  const setField = (key: string, v: Answer) => change((d) => ({ ...d, fields: { ...d.fields, [key]: v } }));
  const setList = (key: ListKey, fn: (items: Item[]) => Item[]) => change((d) => ({ ...d, lists: { ...d.lists, [key]: fn(d.lists[key] ?? []) } }));

  const openTab = (id: string) => { setTab(id); setOpened((o) => (o.includes(id) ? o : [...o, id])); window.scrollTo({ top: 0 }); document.getElementById(`tab-${id}`)?.scrollIntoView({ block: "nearest", inline: "center" }); };
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = TABS[(to + TABS.length) % TABS.length];
    openTab(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };
  const finish = async () => { setFinishing(true); await save(true); setFinishing(false); };

  const current = TABS.findIndex((t) => t.id === tab);
  const nextTab = TABS[current + 1];
  const blocked = status === "conflict" || status === "link";

  const finishButton = (label: string, variant?: "outline") => <Button variant={variant} disabled={finishing || blocked} onClick={finish}>{finishing ? "Sending" : finishedAt ? "Tell us you made changes" : label}</Button>;
  const thanks = finishedAt && !finishing && <p role="status" className="mt-4 flex items-center gap-2 font-semibold"><Check className="h-5 w-5 text-primary" aria-hidden /> Thanks, we have it.</p>;

  return (
    <PortalContext.Provider value={shared}>
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 md:px-8">
      <h1 className="text-3xl font-bold md:text-4xl">{answerText(data.fields.businessName) || loaded.name}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed">Tell us about your business and we&apos;ll use it for your Google profile, website, social media, ads and CRM. Everything saves as you type, so you can stop and come back with the same link. Skip anything that doesn&apos;t apply.</p>

      <div className="sticky top-0 z-30 -mx-4 mt-6 border-b bg-secondary px-4 pt-2 md:-mx-8 md:px-8">
        <SaveStatus status={status} onRetry={() => save()} />
        <div role="tablist" aria-label="Your information" className="flex overflow-x-auto">
          {TABS.map((t, i) => {
            const on = t.id === tab;
            return (
              <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={on} aria-controls={`panel-${t.id}`} tabIndex={on ? 0 : -1}
                onClick={() => openTab(t.id)} onKeyDown={(e) => onTabKey(e, i)}
                className={cn("flex-none whitespace-nowrap rounded-t-md border-b-4 px-2.5 py-2.5 text-left text-sm font-semibold leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", on ? "border-primary bg-card" : "border-transparent hover:bg-muted")}>
                {t.label}
                <span className="mt-1 block text-xs font-normal">{progress(t, data)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {blocked && (
        <div role="alert" className="mt-6 rounded-lg border-2 border-accent bg-card p-5">
          {status === "conflict"
            ? <><p className="font-semibold">These answers were changed somewhere else, so we stopped saving here.</p><p className="mt-2">Copy anything you typed in the last few seconds, then load the newest answers.</p><Button className="mt-4" onClick={() => { dirty.current = false; window.location.reload(); }}>Load the newest answers</Button></>
            : <><p className="font-semibold">This link has been replaced, so we can&apos;t save here any more.</p><p className="mt-2">Copy anything you typed in the last few seconds, then open the newest link we sent you. Can&apos;t find it? Email {mail}.</p></>}
        </div>
      )}

      {TABS.map((t) => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={t.id !== tab}>
          {opened.includes(t.id) && <p className="mt-6 max-w-2xl leading-relaxed">{t.intro}</p>}
          {opened.includes(t.id) && t.builder && <PageBuilder data={data} name={loaded.name} onChange={change} />}
          {opened.includes(t.id) && t.sections.map((s) => (
            <section key={s.id} aria-labelledby={`h-${s.id}`} className="mt-6 rounded-lg border bg-card p-4 text-card-foreground md:p-7">
              <h2 id={`h-${s.id}`} className="text-xl font-bold md:text-2xl">{s.title}</h2>
              {s.intro && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">{s.intro}</p>}
              {s.list
                ? <ListEditor section={s} items={data.lists[s.list] ?? []} suggestions={s.suggestPages ? suggestedPages(data) : unusedIdeas(s, data.lists[s.list] ?? [])} onChange={(fn) => setList(s.list, fn)} />
                : <Fields fields={s.fields} get={(k) => data.fields[k]} set={setField} />}
            </section>
          ))}
        </div>
      ))}

      <div className="mt-8 rounded-lg border bg-card p-5 md:p-7">
        {nextTab ? (
          <>
            <p>{TABS[current].start ? "That's enough for us to begin. Send it now, or keep going. The more you tell us, the better your pages and ads will be." : "Done with this tab? Your answers are saved as you go."}</p>
            <div className="mt-4 flex flex-wrap gap-3"><Button onClick={() => openTab(nextTab.id)}>Next: {nextTab.label}</Button>{TABS[current].start && finishButton("Send what I have", "outline")}</div>
            {TABS[current].start && thanks}
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">All done?</h2>
            <p className="mt-2 leading-relaxed">Let us know and we&apos;ll read through it. You can still change your answers afterwards.</p>
            <div className="mt-4">{finishButton("Tell us you're finished")}</div>
            {thanks}
          </>
        )}
      </div>
    </main>
    </PortalContext.Provider>
  );
}

function SaveStatus({ status, onRetry }: { status: Status; onRetry: () => void }) {
  return (
    <div className="flex min-h-8 items-center justify-end gap-2 pb-1 text-sm" role="status">
      {status === "saved" && <><Check className="h-4 w-4 text-primary" aria-hidden /> Saved</>}
      {(status === "saving" || status === "unsaved") && <><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> Saving</>}
      {status === "error" && <><CircleAlert className="h-4 w-4" aria-hidden /> <strong>Not saved yet.</strong> Check your connection. <button type="button" className="font-semibold text-primary underline" onClick={onRetry}>Try now</button></>}
      {(status === "conflict" || status === "link") && <><CircleAlert className="h-4 w-4" aria-hidden /> <strong>Not saving</strong></>}
    </div>
  );
}

function Fields({ fields, get, set }: { fields: Field[]; get: (key: string) => Answer | undefined; set: (key: string, v: Answer) => void }) {
  return (
    <div className="mt-5 grid gap-x-6 gap-y-5 md:grid-cols-2">
      {fields.map((f) => <FieldInput key={f.key} field={f} value={get(f.key)} onChange={(v) => set(f.key, v)} />)}
    </div>
  );
}

const INPUT_TYPE = { email: "email", tel: "tel", url: "url", date: "date" } as const;

function FieldInput({ field: f, value, onChange }: { field: Field; value: Answer | undefined; onChange: (v: Answer) => void }) {
  const id = useId();
  const str = typeof value === "string" ? value : "";
  const help = f.help && <p id={`${id}-help`} className="mt-1 text-sm text-muted-foreground">{f.help}</p>;
  const described = f.help ? `${id}-help` : undefined;

  if (f.kind === "hours") return <Hours label={f.label} value={(value as Record<string, DayHours> | undefined) ?? {}} onChange={onChange} />;
  if (f.kind === "files") return <FilesInput field={f} value={(value as FileRef[] | undefined) ?? []} onChange={onChange} />;
  if (f.kind === "checks") {
    const picked = (value as string[] | undefined) ?? [];
    return (
      <fieldset className="md:col-span-2">
        <legend className="text-sm font-medium">{f.label}</legend>
        {help}
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {f.options!.map((o) => (
            <label key={o} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5 flex-none accent-[var(--primary)]" checked={picked.includes(o)} onChange={(e) => onChange(e.target.checked ? [...picked, o] : picked.filter((x) => x !== o))} />
              {o}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <div className={cn("flex flex-col", f.kind === "long" && "md:col-span-2")}>
      <Label htmlFor={id}>{f.label}</Label>
      {help}
      <div className="mt-2">
        {f.kind === "long" ? (
          <>
            <Textarea id={id} aria-describedby={described} className="text-base md:text-sm" maxLength={maxLength(f)} value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
            {f.lineMax && <TooLong text={str} max={f.lineMax} />}
            {f.max && <p className="mt-1 text-right text-xs text-muted-foreground">{str.length} of {f.max} characters</p>}
          </>
        ) : f.kind === "choice" ? (
          <NativeSelect id={id} aria-describedby={described} className="text-base md:text-sm" value={str} onChange={(e) => onChange(e.target.value)}>
            <option value="">Choose one</option>
            {f.options!.map((o) => <option key={o}>{o}</option>)}
          </NativeSelect>
        ) : (
          <Input id={id} aria-describedby={described} className="text-base md:text-sm" type={f.kind === "text" ? "text" : INPUT_TYPE[f.kind]} maxLength={maxLength(f)} value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
        )}
      </div>
    </div>
  );
}

function TooLong({ text, max }: { text: string; max: number }) {
  const long = text.split("\n").map((l) => l.trim()).filter((l) => l.length > max);
  return <div role="status" className="mt-1 text-sm">{long.map((l, i) => <p key={i} className="break-words"><strong>{l.length - max} too long:</strong> {l}</p>)}</div>;
}

function Hours({ label, value, onChange }: { label: string; value: Record<string, DayHours>; onChange: (v: Record<string, DayHours>) => void }) {
  const day = (d: string): DayHours => value[d] ?? { status: "", open: "", close: "" };
  const set = (d: string, patch: Partial<DayHours>) => {
    const next = { ...day(d), ...patch };
    if (patch.status === "open" && !next.open && !next.close) Object.assign(next, { open: "08:00", close: "17:00" });
    onChange({ ...value, [d]: next });
  };
  return (
    <fieldset className="md:col-span-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 divide-y">
        {DAYS.map((d) => {
          const h = day(d);
          return (
            <div key={d} className="grid grid-cols-2 items-center gap-2 py-2 sm:grid-cols-[7rem_10rem_1fr]">
              <span className="text-sm font-medium">{d}</span>
              <NativeSelect aria-label={`${d}: open or closed`} className="text-base md:text-sm" value={h.status} onChange={(e) => set(d, { status: e.target.value as DayHours["status"] })}>
                <option value="">Choose one</option><option value="open">Open</option><option value="closed">Closed</option><option value="24h">Open 24 hours</option>
              </NativeSelect>
              {h.status === "open" && (
                <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <Input type="time" aria-label={`${d}: opens`} className="text-base md:text-sm" value={h.open} onChange={(e) => set(d, { open: e.target.value })} />
                  <span className="text-sm">to</span>
                  <Input type="time" aria-label={`${d}: closes`} className="text-base md:text-sm" value={h.close} onChange={(e) => set(d, { close: e.target.value })} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Button size="sm" variant="outline" className="mt-3" disabled={!day("Monday").status} onClick={() => onChange({ ...value, ...Object.fromEntries(DAYS.slice(1, 5).map((d) => [d, day("Monday")])) })}>Copy Monday to Tuesday through Friday</Button>
    </fieldset>
  );
}

function ListEditor({ section: s, items, suggestions, onChange }: { section: ListSection; items: Item[]; suggestions: { name: string; kind?: string }[]; onChange: (fn: (items: Item[]) => Item[]) => void }) {
  // Short boxes stay open. Long ones fold up so a list of ten services is still easy to scan.
  const folds = s.fields.length > 5;
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [removing, setRemoving] = useState("");
  const added = useRef("");
  const box = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!added.current) return;
    box.current?.querySelector<HTMLInputElement>(`[data-item="${added.current}"] input`)?.focus();
    added.current = "";
  }, [items]);

  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (!n.delete(id)) n.add(id); return n; });
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  const add = () => {
    const id = newId();
    added.current = id;
    setOpen((o) => new Set(o).add(id));
    onChange((all) => [...all, { id }]);
  };
  // A suggestion fills the first empty box, if there is one, instead of adding another.
  const use = ({ name, kind }: { name: string; kind?: string }) => {
    const answers = { [s.nameKey]: name, ...(kind && { kind }) };
    const id = newId();
    onChange((all) => {
      const empty = all.find((i) => !s.fields.some((f) => answerText(i[f.key])));
      return empty ? all.map((i) => (i === empty ? { ...i, ...answers } : i)) : [...all, { id, ...answers }];
    });
  };
  const remove = (id: string) => { setRemoving(""); onChange((all) => all.filter((i) => i.id !== id)); addButton.current?.focus(); };

  return (
    <div ref={box} className="mt-5">
      <ol className="space-y-4">
        {items.map((item, n) => {
          const name = answerText(item[s.nameKey]) || `New ${s.item}`;
          const isOpen = !folds || open.has(item.id);
          const answered = s.fields.filter((f) => f.key !== s.nameKey && answerText(item[f.key])).length;
          return (
            <li key={item.id} data-item={item.id} className="rounded-md border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                {folds ? (
                  <button type="button" aria-expanded={isOpen} onClick={() => toggle(item.id)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <ChevronDown className={cn("h-5 w-5 flex-none transition-transform", isOpen && "rotate-180")} aria-hidden />
                    <span className="min-w-0"><span className="block break-words font-semibold">{n + 1}. {name}</span><span className="block text-xs text-muted-foreground">{answered} of {s.fields.length - 1} answered</span></span>
                  </button>
                ) : <span className="min-w-0 break-words font-semibold">{n + 1}. {name}</span>}
                <Button variant="outline" className="min-h-11 flex-none px-3" aria-label={`Remove ${name}`} onClick={() => setRemoving(item.id)}>Remove</Button>
              </div>
              {removing === item.id && (
                <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-md bg-secondary p-3 text-sm">
                  <span>Remove {name}{s.list === "services" || s.list === "towns" ? " from the Google Business Profile and Website tabs" : ""}? This can&apos;t be undone.</span>
                  <Button size="sm" onClick={() => remove(item.id)}>Remove</Button>
                  <Button size="sm" variant="outline" onClick={() => setRemoving("")}>Keep it</Button>
                </div>
              )}
              <div hidden={!isOpen}><Fields fields={s.fields} get={(k) => item[k]} set={(k, v) => onChange((all) => all.map((i) => (i.id === item.id ? { ...i, [k]: v as Item[string] } : i)))} /></div>
            </li>
          );
        })}
      </ol>
      {suggestions.length > 0 && items.length < MAX_ITEMS && (
        <div className={cn("rounded-md bg-secondary p-4", items.length > 0 && "mt-4")}>
          <p className="text-sm font-medium">{s.ideasIntro ?? "Pages you may want"}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.slice(0, 24).map((p) => <Button key={p.name} variant="outline" className="h-auto min-h-11 whitespace-normal bg-card px-3 py-2 text-left" onClick={() => use(p)}><Plus className="h-4 w-4 flex-none" aria-hidden /> {p.name}</Button>)}
          </div>
        </div>
      )}
      <Button ref={addButton} variant="outline" className={cn((items.length > 0 || suggestions.length > 0) && "mt-4")} disabled={items.length >= MAX_ITEMS} onClick={add}><Plus className="h-4 w-4" aria-hidden /> Add {/^[aeiou]/.test(s.item) ? "an" : "a"} {s.item}</Button>
    </div>
  );
}
