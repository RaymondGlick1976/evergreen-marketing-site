"use client";
import { useState } from "react";
import { usePuck } from "@puckeditor/core";
import { seoChecks, type Level } from "@/builder/lib/seo-checks";
import { useSite } from "@/builder/components/SiteContext";
import { siteUrl } from "@/builder/lib/site-types";

const color: Record<Level, string> = { good: "#1a7f37", warn: "#b7791f", bad: "#b42318" };
const icon: Record<Level, string> = { good: "✓", warn: "!", bad: "✕" };

export function SeoPanel({ slug }: { slug: string }) {
  const { appState } = usePuck();
  const site = useSite();
  const [open, setOpen] = useState(false);
  const btn: React.CSSProperties = { padding: "8px 14px", border: "1px solid #c8c8c8", borderRadius: 6, background: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 600 };
  const r = seoChecks(appState.data, site);
  const trunc = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
  const url = `${siteUrl(site).replace(/^https?:\/\//, "")}${slug === "home" ? "" : ` › ${slug}`}`;
  const scoreColor = r.score >= 80 ? "#1a7f37" : r.score >= 50 ? "#b7791f" : "#b42318";
  const order: Level[] = ["bad", "warn", "good"];
  return (
    <>
      <button type="button" style={btn} onClick={() => setOpen(true)}>SEO check <span style={{ color: scoreColor }}>{r.score}%</span></button>
      {open && (
        <div role="dialog" aria-modal="true" onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 100000, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 640, maxHeight: "90vh", overflow: "auto", padding: 24, fontFamily: "system-ui, sans-serif", color: "#222" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>SEO check <span style={{ color: scoreColor }}>{r.score}%</span></h2>
              <button type="button" style={btn} onClick={() => setOpen(false)}>Close</button>
            </div>
            <p style={{ margin: "16px 0 6px", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#666" }}>How it may look in Google</p>
            <div style={{ border: "1px solid #e3e3e3", borderRadius: 8, padding: 14 }}>
              <div style={{ fontSize: 13, color: "#4d5156" }}>{url}</div>
              <div style={{ fontSize: 20, color: "#1a0dab", margin: "2px 0" }}>{trunc(r.title || "(no title)", 60)}</div>
              <div style={{ fontSize: 14, color: "#4d5156", lineHeight: 1.5 }}>{trunc(r.description || "(no description)", 160)}</div>
            </div>
            <p style={{ margin: "20px 0 8px", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#666" }}>Checks (fix red first, then orange)</p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              {order.flatMap((lvl) => r.checks.filter((c) => c.level === lvl)).map((c, i) => (
                <li key={i} style={{ display: "flex", gap: 10, fontSize: 14, lineHeight: 1.45 }}>
                  <span style={{ flex: "none", width: 22, height: 22, borderRadius: 11, background: color[c.level], color: "#fff", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon[c.level]}</span>
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 16, fontSize: 12, color: "#666" }}>Title, description, canonical and structured-data settings are in the Page panel (click an empty area of the preview).</p>
          </div>
        </div>
      )}
    </>
  );
}
