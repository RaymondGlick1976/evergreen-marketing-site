"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { parsePageJson } from "@/components/PuckEditor";

type PageInfo = { slug: string; title: string; blocks: number };
const SLUG_RE = /^(?!(settings|admin|api)$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function AdminHome() {
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [slug, setSlug] = useState("");
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/pages");
    setPages((await res.json()).pages);
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (s: string, data: unknown) => {
    const res = await fetch(`/api/pages/${s}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error((await res.json()).error);
  };

  const create = async () => {
    if (!SLUG_RE.test(slug)) return setMsg("Use lowercase letters, numbers and dashes only (e.g. kitchen-remodeling-springfield).");
    await save(slug, { content: [], root: { props: { title: `${slug.replace(/-/g, " ")}` } } });
    window.location.href = `/admin/${slug}`;
  };

  const importFile = async (file: File) => {
    try {
      const { data, dropped } = parsePageJson(await file.text());
      const base = file.name.replace(/\.json$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const target = window.prompt("Save imported page as (slug):", base || "imported-page");
      if (!target) return;
      if (!SLUG_RE.test(target)) return setMsg("Invalid slug.");
      if (pages.some((p) => p.slug === target) && !window.confirm(`"${target}" already exists. Overwrite it?`)) return;
      await save(target, data);
      setMsg(`Imported to content/pages/${target}.json${dropped.length ? ` (skipped unknown blocks: ${dropped.join(", ")})` : ""}`);
      load();
    } catch (e) {
      setMsg(`Import failed: ${(e as Error).message}`);
    }
  };

  const remove = async (s: string) => {
    if (!window.confirm(`Delete content/pages/${s}.json? This cannot be undone.`)) return;
    await fetch(`/api/pages/${s}`, { method: "DELETE" });
    load();
  };

  const card: React.CSSProperties = { background: "#fff", border: "1px solid #e3d8c6", borderRadius: 12, padding: 20 };
  const btn: React.CSSProperties = { padding: "10px 16px", borderRadius: 8, border: "1px solid #7a4a21", background: "#7a4a21", color: "#fff", fontWeight: 600, cursor: "pointer" };
  const btn2: React.CSSProperties = { ...btn, background: "#fff", color: "#7a4a21" };
  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: 32, fontWeight: 700 }}>Pages</h1>
        <a href="/admin/settings/" style={{ padding: "10px 16px", borderRadius: 8, background: "#2f5d50", color: "#fff", fontWeight: 600, textDecoration: "none" }}>⚙ Site settings (colors, fonts, business info)</a>
      </div>
      <p style={{ color: "#6b5a48", marginTop: 6 }}>Pages are saved as JSON in <code>content/pages</code>. Run <code>npm run build</code> to export static HTML.</p>

      <div style={{ ...card, marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="new-page-slug" style={{ flex: 1, minWidth: 200, padding: "10px 12px", border: "1px solid #d9ccb6", borderRadius: 8 }} />
        <button style={btn} onClick={create}>Create page</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
        <button style={btn2} onClick={() => fileRef.current?.click()}>Import JSON</button>
      </div>
      {msg && <p style={{ marginTop: 12, color: "#2f5d50", fontWeight: 600 }}>{msg}</p>}

      <ul style={{ marginTop: 24, display: "grid", gap: 12, listStyle: "none", padding: 0 }}>
        {pages.map((p) => (
          <li key={p.slug} style={{ ...card, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <p style={{ fontWeight: 700 }}>{p.title}</p>
              <p style={{ fontSize: 13, color: "#6b5a48" }}>{p.slug}.json · {p.blocks} blocks · {p.slug === "home" ? "/" : `/${p.slug}/`}</p>
            </div>
            <a href={`/admin/${p.slug}`} style={{ ...btn, textDecoration: "none" }}>Edit</a>
            <a href={p.slug === "home" ? "/" : `/${p.slug}/`} target="_blank" rel="noreferrer" style={{ ...btn2, textDecoration: "none" }}>View</a>
            <button style={{ ...btn2, borderColor: "#b42318", color: "#b42318" }} onClick={() => remove(p.slug)}>Delete</button>
          </li>
        ))}
        {pages.length === 0 && <li style={{ color: "#6b5a48" }}>No pages yet. Create one above.</li>}
      </ul>
    </div>
  );
}
