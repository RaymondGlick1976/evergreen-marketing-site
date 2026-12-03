"use client";
import { usePathname } from "next/navigation";

/** Floating "Edit this page" button. Only rendered by `next dev` (see app/layout.tsx), never in the static export. */
export function DevEditLink() {
  const path = usePathname() ?? "/";
  if (path.startsWith("/admin")) return null;
  const slug = path === "/" ? "home" : path.replace(/^\/|\/$/g, "");
  const style: React.CSSProperties = {
    position: "fixed", right: 16, bottom: 16, zIndex: 9999, display: "flex", gap: 8,
    font: "600 14px system-ui, sans-serif",
  };
  const btn: React.CSSProperties = { background: "#2f5d50", color: "#fff", padding: "10px 16px", borderRadius: 999, textDecoration: "none", boxShadow: "0 4px 14px rgba(0,0,0,.3)" };
  return (
    <div style={style}>
      <a href="/admin/" style={{ ...btn, background: "#fff", color: "#2f5d50" }}>All pages</a>
      <a href={`/admin/${slug}/`} style={btn}>Edit this page</a>
    </div>
  );
}
