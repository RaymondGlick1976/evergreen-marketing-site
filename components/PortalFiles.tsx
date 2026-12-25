"use client";
import { createContext, useContext, useEffect, useId, useRef, useState, type RefObject } from "react";
import { FileText, LoaderCircle, Upload, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { canName, cropBox, makeImage, openImage, renamed, type Focus, type ImageRule, type ImageSize } from "@/lib/image-tools";
import { FILE_PART_BYTES, FILE_TYPES, MAX_FILE_BYTES, maxFiles, type Field, type FileRef } from "@/lib/portal-fields";

const API = "/client-portal-file/";
/** `busy` counts uploads in progress, so the page can warn before closing. */
export const PortalContext = createContext<{ portalKey: string; busy: RefObject<number> }>({ portalKey: "", busy: { current: 0 } });

const megabytes = (n: number) => (n < 100_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1_000_000).toFixed(1)} MB`);
const PROBLEMS: Record<string, string> = {
  type: `isn't a file type we can use. Try ${Object.values(FILE_TYPES).join(", ")}.`,
  size: `is over ${MAX_FILE_BYTES / 1_000_000} MB. Paste a link to it instead.`,
  full: "didn't fit. You've reached the most files we can hold, so remove some first.",
  link: "didn't upload because this link has been replaced. Open the newest link we sent you.",
};

export async function uploadFile(file: File, portalKey: string, onProgress: (done: number) => void): Promise<FileRef> {
  if (file.size > MAX_FILE_BYTES) throw new Error("size");
  if (!file.size) throw new Error("type");
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const parts = Math.ceil(file.size / FILE_PART_BYTES);
  let out: { file?: FileRef } = {};
  for (let part = 0; part < parts; part++) {
    const query = new URLSearchParams({ id, part: String(part), size: String(file.size), name: file.name });
    const res = await fetch(`${API}?${query}`, { method: "PUT", headers: { "x-portal-key": portalKey, "Content-Type": "application/octet-stream" }, body: file.slice(part * FILE_PART_BYTES, (part + 1) * FILE_PART_BYTES) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? "server");
    out = body;
    onProgress((part + 1) / parts);
  }
  if (!out.file) throw new Error("server");
  return out.file;
}

type Waiting = { file: File; image: ImageBitmap };

export function FilesInput({ field, value, onChange }: { field: Field; value: FileRef[]; onChange: (v: FileRef[]) => void }) {
  const { portalKey, busy } = useContext(PortalContext);
  const { label, help, image: rule } = field;
  const most = maxFiles(field);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(value);
  latest.current = value;
  const [working, setWorking] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [sizing, setSizing] = useState<Waiting[]>([]);

  const update = (fn: (all: FileRef[]) => FileRef[]) => { latest.current = fn(latest.current); onChange(latest.current); };
  const explain = (file: File, e: unknown) => `${file.name} ${rule && (e as Error).message === "type" ? "couldn't be opened as a picture. Save it as a JPG or PNG and try again." : PROBLEMS[(e as Error).message] ?? "didn't upload. Check your connection and try again."}`;
  const send = async (file: File) => {
    if (latest.current.length >= most) throw new Error("room");
    setWorking(`Uploading ${file.name}`);
    const ref = await uploadFile(file, portalKey, (done) => setWorking(`Uploading ${file.name}, ${Math.round(done * 100)}%`));
    update((all) => [...all, ref]);
  };
  /** Runs one job for each file, carrying on past any that fail. */
  const each = async <T,>(list: T[], fileOf: (t: T) => File, job: (t: T) => Promise<void>) => {
    const bad: string[] = [];
    setProblems([]);
    busy.current++;
    for (const t of list) {
      try { setWorking(`Getting ${fileOf(t).name} ready`); await job(t); }
      catch (e) { bad.push((e as Error).message === "room" ? `${fileOf(t).name} wasn't added, because only ${most} files fit here.` : explain(fileOf(t), e)); }
    }
    busy.current--;
    setWorking("");
    setProblems(bad);
  };

  const add = (picked: File[]) => each(picked, (f) => f, async (file) => {
    if (!rule) return send(file);
    const image = await openImage(file);
    if (rule.sizes) return setSizing((all) => [...all, { file, image }]);
    try { await send(await makeImage(image, file.name, rule)); } finally { image.close(); }
  });

  const makeSizes = (w: Waiting, sizes: ImageSize[], focus: Focus) => {
    setSizing((all) => all.filter((x) => x !== w));
    each(sizes, () => w.file, async (size) => send(await makeImage(w.image, w.file.name, rule!, size, focus))).finally(() => w.image.close());
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="md:col-span-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!working) add([...e.dataTransfer.files]); }}>
      <p id={`${id}-label`} className="text-sm font-medium">{label}</p>
      {help && <p className="mt-1 text-sm text-muted-foreground">{help}</p>}
      {value.length > 0 && (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {value.map((f) => (
            <li key={f.id} className="rounded-md border bg-card p-2">
              <div className="flex items-center gap-3">
                <Thumb file={f} portalKey={portalKey} />
                <span className="min-w-0 flex-1 text-sm"><span className="block break-words font-medium leading-snug">{f.name}</span><span className="text-xs text-muted-foreground">{megabytes(f.size)}</span></span>
                <Button variant="outline" className="min-h-11 flex-none px-3" aria-label={`Remove ${f.name}`} disabled={!!working} onClick={() => update((all) => all.filter((x) => x.id !== f.id))}>Remove</Button>
              </div>
              {rule && <Describe file={f} newName={renamed(f.name, f.note ?? "", rule.sizes, value.filter((x) => x.id !== f.id).map((x) => x.name))} onChange={(change) => update((all) => all.map((x) => (x.id === f.id ? { ...x, ...change } : x)))} />}
            </li>
          ))}
        </ul>
      )}
      {sizing[0] && rule && <SizePicker key={`${sizing[0].file.name}-${sizing.length}`} waiting={sizing[0]} left={sizing.length} rule={rule} disabled={!!working} onSave={(sizes, focus) => makeSizes(sizing[0], sizes, focus)} onSkip={() => { sizing[0].image.close(); setSizing((all) => all.slice(1)); }} />}
      <div className="mt-2 flex flex-wrap items-center gap-3 rounded-md border border-dashed border-input p-4">
        <input ref={input} type="file" multiple hidden accept={rule ? "image/*" : [...Object.keys(FILE_TYPES), ".csv", ".xlsx"].join(",")} onChange={(e) => { const picked = [...(e.target.files ?? [])]; e.target.value = ""; if (picked.length) add(picked); }} />
        <Button variant="outline" size="sm" className="h-11" aria-describedby={`${id}-label`} disabled={!!working || value.length >= most} onClick={() => input.current?.click()}><Upload className="h-4 w-4" aria-hidden /> {rule ? "Choose pictures" : "Choose files"}</Button>
        <span className="min-w-0 flex-1 break-words text-sm text-muted-foreground" role="status">{working ? <span className="flex items-center gap-2"><LoaderCircle className="h-4 w-4 flex-none animate-spin" aria-hidden /><span className="min-w-0 break-words">{working}</span></span> : rule ? "or drop them here." : `or drop them here. Up to ${MAX_FILE_BYTES / 1_000_000} MB each.`}</span>
      </div>
      {problems.length > 0 && <ul role="alert" className="mt-2 space-y-1 text-sm font-medium">{problems.map((p, i) => <li key={i} className="break-words">{p}</li>)}</ul>}
    </div>
  );
}

/** A short description of a picture, and a button that turns it into the file's name. */
function Describe({ file, newName, onChange }: { file: FileRef; newName: string; onChange: (change: Partial<FileRef>) => void }) {
  const id = useId();
  const note = file.note ?? "";
  const ok = canName(note);
  const done = ok && newName === file.name;
  const rename = () => { if (ok && !done) onChange({ name: newName }); };
  return (
    <div className="mt-2">
      <div className="flex gap-2">
        <Input aria-label={`Describe ${file.name} in 2 to 5 words`} aria-describedby={`${id}-hint`} className="h-11 min-w-0 flex-1 text-base md:text-sm" placeholder="Describe it in 2 to 5 words" maxLength={300} value={note} onChange={(e) => onChange({ note: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); rename(); } }} />
        <Button variant="outline" className="min-h-11 flex-none px-3" aria-label={`Rename ${file.name}`} disabled={!ok || done} onClick={rename}>Rename</Button>
      </div>
      <p id={`${id}-hint`} role="status" className="mt-1 break-words text-xs text-muted-foreground">{!note.trim() ? "" : !ok ? "Use 2 to 5 words to rename it." : done ? "The file name matches." : `New name: ${newName}`}</p>
    </div>
  );
}

function SizePicker({ waiting: { file, image }, left, rule, disabled, onSave, onSkip }: { waiting: Waiting; left: number; rule: ImageRule; disabled: boolean; onSave: (sizes: ImageSize[], focus: Focus) => void; onSkip: () => void }) {
  const id = useId();
  const sizes = rule.sizes!;
  const [picked, setPicked] = useState([sizes[0].name]);
  const [focus, setFocus] = useState<Focus>({ x: 50, y: 50 });
  const chosen = sizes.filter((s) => picked.includes(s.name));
  const small = chosen.filter((s) => cropBox(image.width, image.height, s, focus).tooSmall);
  return (
    <div role="group" aria-label={`Choose sizes for ${file.name}`} className="mt-3 rounded-md border-2 border-primary bg-card p-4">
      <p className="break-words font-semibold">{file.name}</p>
      <p className="mt-1 text-sm text-muted-foreground">Tick the sizes you want.{left > 1 ? ` ${left - 1} more after this one.` : ""}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {sizes.map((s) => (
          <label key={s.name} className="flex cursor-pointer flex-col justify-end gap-2 rounded-md border p-2 text-sm has-checked:border-primary has-checked:bg-secondary">
            <Preview image={image} size={s} focus={focus} />
            <span className="flex items-start gap-2"><input type="checkbox" className="mt-0.5 h-5 w-5 flex-none accent-[var(--primary)]" checked={picked.includes(s.name)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.name] : p.filter((n) => n !== s.name)))} /><span>{s.name}<span className="block text-xs text-muted-foreground">{s.width} × {s.height}</span></span></span>
          </label>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {([["x", "Move left or right"], ["y", "Move up or down"]] as const).map(([axis, text]) => (
          <div key={axis}><label htmlFor={`${id}-${axis}`} className="text-sm font-medium">{text}</label><input id={`${id}-${axis}`} type="range" min={0} max={100} className="mt-2 block h-6 w-full accent-[var(--primary)]" value={focus[axis]} onChange={(e) => setFocus({ ...focus, [axis]: Number(e.target.value) })} /></div>
        ))}
      </div>
      {small.length > 0 && <p role="status" className="mt-3 text-sm font-medium">This picture is small, so it may look blurry as: {small.map((s) => s.name).join(", ")}.</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={disabled || !chosen.length} onClick={() => onSave(chosen, focus)}>{chosen.length > 1 ? `Add ${chosen.length} sizes` : "Add picture"}</Button>
        <Button variant="outline" disabled={disabled} onClick={onSkip}>Don&apos;t add it</Button>
      </div>
    </div>
  );
}

function Preview({ image, size, focus }: { image: ImageBitmap; size: ImageSize; focus: Focus }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!, b = cropBox(image.width, image.height, size, focus);
    c.width = 240; c.height = Math.round((240 * size.height) / size.width);
    c.getContext("2d")!.drawImage(image, b.x, b.y, b.width, b.height, 0, 0, c.width, c.height);
  }, [image, size, focus]);
  return <canvas ref={canvas} aria-hidden className="mx-auto max-h-40 max-w-full rounded" />;
}

/** Pictures need the private key to load, so they can't be a plain image address. */
function Thumb({ file, portalKey }: { file: FileRef; portalKey: string }) {
  const [src, setSrc] = useState("");
  const isImage = file.type.startsWith("image/");
  useEffect(() => {
    if (!isImage) return;
    let made = "", gone = false;
    fetch(`${API}?id=${file.id}`, { headers: { "x-portal-key": portalKey } })
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => { if (b && !gone) setSrc((made = URL.createObjectURL(b))); })
      .catch(() => {});
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [file.id, isImage, portalKey]);
  const Icon = file.type.startsWith("video/") ? Video : FileText;
  return src ? <img src={src} alt="" className="h-14 w-14 flex-none rounded object-cover" /> : <span className="flex h-14 w-14 flex-none items-center justify-center rounded bg-muted"><Icon className="h-6 w-6" aria-hidden /></span>;
}
