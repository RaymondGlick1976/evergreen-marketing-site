"use client";
import { useRef, type ReactNode } from "react";
import { Puck, usePuck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { config } from "@/puck/config";
import { SeoPanel } from "@/components/SeoPanel";

const knownTypes = new Set(Object.keys(config.components));

/** Validates imported JSON and drops blocks whose type this editor does not know. */
export function parsePageJson(text: string): { data: Data; dropped: string[] } {
  const json = JSON.parse(text);
  if (!json || !Array.isArray(json.content)) throw new Error("This file is not Puck page JSON (missing a content array).");
  const dropped: string[] = [];
  const content = json.content.filter((b: { type: string }) => {
    const ok = knownTypes.has(b?.type);
    if (!ok) dropped.push(String(b?.type));
    return ok;
  });
  return { data: { ...json, content, root: json.root ?? { props: {} } }, dropped };
}

function HeaderTools({ slug, children }: { slug: string; children: ReactNode }) {
  const { appState, dispatch } = usePuck();
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File) => {
    try {
      const { data, dropped } = parsePageJson(await file.text());
      dispatch({ type: "setData", data });
      if (dropped.length) alert(`Imported. Skipped unknown blocks: ${dropped.join(", ")}`);
    } catch (e) {
      alert(`Import failed: ${(e as Error).message}`);
    }
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(appState.data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const btn: React.CSSProperties = { padding: "8px 14px", border: "1px solid #c8c8c8", borderRadius: 6, background: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 600 };
  return (
    <>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
      <a href="/admin/" style={{ ...btn, textDecoration: "none", color: "inherit" }}>← All pages</a>
      <a href="/admin/settings/" style={{ ...btn, textDecoration: "none", color: "inherit" }}>Site settings</a>
      <SeoPanel slug={slug} />
      <button type="button" style={btn} onClick={() => fileRef.current?.click()}>Import JSON</button>
      <button type="button" style={btn} onClick={download}>Download JSON</button>
      {children}
    </>
  );
}

export function PuckEditor({ slug, initialData }: { slug: string; initialData: Data }) {
  return (
    <Puck
      config={config}
      data={initialData}
      headerTitle={`Editing: ${slug}`}
      headerPath={slug === "home" ? "/" : `/${slug}/`}
      overrides={{ headerActions: ({ children }) => <HeaderTools slug={slug}>{children}</HeaderTools> }}
      onPublish={async (data) => {
        const res = await fetch(`/api/pages/${slug}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        const out = await res.json();
        if (!res.ok) alert(`Save failed: ${out.error}`);
        else alert(`Saved to ${out.file}`);
      }}
    />
  );
}
