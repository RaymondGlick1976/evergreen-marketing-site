"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { ThemePreview } from "@/components/ThemePreview";
import { ICON_NAMES } from "@/puck/icons";
import { parseLocations, type ServiceItem, type SiteSettings } from "@/lib/site-types";
import { BODY_FONTS, HEADING_FONTS, SCHEMES, contrast, fontsHref, isHex, themeVars, type Corners, type ThemeColors } from "@/lib/themes";

const TABS = ["Business", "Colors", "Fonts", "Services", "Locations"] as const;
type Tab = (typeof TABS)[number];

const C = { brand: "#2f5d50", line: "#e3d8c6", muted: "#6b5a48" };
const input: CSSProperties = { width: "100%", padding: "10px 12px", border: "1px solid #d9ccb6", borderRadius: 8, fontSize: 15, background: "#fff", boxSizing: "border-box" };
const btn: CSSProperties = { padding: "10px 16px", borderRadius: 8, border: `1px solid ${C.brand}`, background: "#fff", color: C.brand, fontWeight: 600, cursor: "pointer", fontSize: 14 };
const btnPrimary: CSSProperties = { ...btn, background: C.brand, color: "#fff" };
const card: CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 12, padding: 20 };

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ display: "block", fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{label}</span>
      {children}
      {hint && <span style={{ display: "block", fontSize: 12, color: C.muted, marginTop: 4 }}>{hint}</span>}
    </label>
  );
}

const colorLabels: [keyof ThemeColors, string, string][] = [
  ["primary", "Main color", "Buttons, links, icons"],
  ["accent", "Accent color", "Second buttons and highlights"],
  ["background", "Page background", "Behind everything"],
  ["text", "Text color", "Headings and body text"],
  ["surface", "Section background", "Alternating bands (cream/gray)"],
  ["dark", "Dark sections", "Hero, footer, dark bands"],
];

export function SettingsEditor({ initial }: { initial: SiteSettings }) {
  const [s, setS] = useState<SiteSettings>(initial);
  const [tab, setTab] = useState<Tab>("Business");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const biz = (k: keyof SiteSettings["business"], v: string) => setS((p) => ({ ...p, business: { ...p.business, [k]: v } }));
  const setTheme = (patch: Partial<SiteSettings["theme"]>) => setS((p) => ({ ...p, theme: { ...p.theme, ...patch } }));
  const setColor = (k: keyof ThemeColors, v: string) => setS((p) => ({ ...p, theme: { ...p.theme, scheme: "custom", colors: { ...p.theme.colors, [k]: v } } }));
  const setServices = (fn: (list: ServiceItem[]) => ServiceItem[]) => setS((p) => ({ ...p, services: fn(p.services) }));

  const save = async () => {
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/settings/", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
      const out = await res.json();
      setMsg(res.ok ? "Saved. Reload any open page or the editor to see the changes." : `Save failed: ${out.error}`);
    } catch (e) {
      setMsg(`Save failed: ${(e as Error).message}`);
    }
    setSaving(false);
  };

  const t = s.theme;
  const textContrast = isHex(t.colors.text) && isHex(t.colors.background) ? contrast(t.colors.text, t.colors.background) : 21;
  const allFonts = fontsHref(t, [...HEADING_FONTS, ...BODY_FONTS]);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: "28px 16px 80px", fontFamily: "system-ui, sans-serif", color: "#2b2118" }}>
      {allFonts && <link rel="stylesheet" href={allFonts} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <a href="/admin/" style={{ color: C.brand, fontWeight: 600, textDecoration: "none" }}>← All pages</a>
          <h1 style={{ fontSize: 30, fontWeight: 700, margin: "6px 0 0" }}>Site settings</h1>
          <p style={{ color: C.muted, margin: "4px 0 0" }}>These apply to every page on the site.</p>
        </div>
        <button style={btnPrimary} onClick={save} disabled={saving}>{saving ? "Saving..." : "Save settings"}</button>
      </div>
      {msg && <p style={{ marginTop: 12, fontWeight: 600, color: msg.startsWith("Saved") ? C.brand : "#b42318" }}>{msg}</p>}

      <div role="tablist" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "20px 0" }}>
        {TABS.map((x) => (
          <button key={x} role="tab" aria-selected={tab === x} onClick={() => setTab(x)} style={tab === x ? btnPrimary : btn}>{x}</button>
        ))}
      </div>

      {tab === "Business" && (
        <div style={{ ...card, display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          <Field label="Business name"><input style={input} value={s.business.name} onChange={(e) => biz("name", e.target.value)} /></Field>
          <Field label="Tagline" hint="One short line under the name in the footer."><input style={input} value={s.business.tagline} onChange={(e) => biz("tagline", e.target.value)} /></Field>
          <Field label="Phone"><input style={input} type="tel" value={s.business.phone} onChange={(e) => biz("phone", e.target.value)} /></Field>
          <Field label="Email"><input style={input} type="email" value={s.business.email} onChange={(e) => biz("email", e.target.value)} /></Field>
          <Field label="Street address" hint="Leave blank if customers don't visit you."><input style={input} value={s.business.street} onChange={(e) => biz("street", e.target.value)} /></Field>
          <Field label="City"><input style={input} value={s.business.city} onChange={(e) => biz("city", e.target.value)} /></Field>
          <Field label="State"><input style={input} value={s.business.state} onChange={(e) => biz("state", e.target.value)} /></Field>
          <Field label="ZIP code"><input style={input} value={s.business.postalCode} onChange={(e) => biz("postalCode", e.target.value)} /></Field>
          <Field label="Hours"><input style={input} value={s.business.hours} onChange={(e) => biz("hours", e.target.value)} /></Field>
          <Field label="Service area sentence" hint='Shown in the footer, e.g. "Serving Western Massachusetts".'><input style={input} value={s.business.serviceArea} onChange={(e) => biz("serviceArea", e.target.value)} /></Field>
          <Field label="Regions served (comma separated)" hint="Used for Google's business data and the SEO check."><input style={input} value={s.business.areaServed.join(", ")} onChange={(e) => setS((p) => ({ ...p, business: { ...p.business, areaServed: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) } }))} /></Field>
          <Field label="Website address" hint="Your live address, e.g. https://example.com. Used for the sitemap."><input style={input} value={s.business.url} onChange={(e) => biz("url", e.target.value)} placeholder="https://" /></Field>
          <div style={{ gridColumn: "1 / -1" }}>
            <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>Social links</p>
            {s.business.social.map((x, i) => (
              <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                <input style={{ ...input, flex: "1 1 140px", width: "auto" }} placeholder="Facebook" value={x.label} onChange={(e) => setS((p) => ({ ...p, business: { ...p.business, social: p.business.social.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) } }))} />
                <input style={{ ...input, flex: "3 1 220px", width: "auto" }} placeholder="https://facebook.com/yourpage" value={x.href} onChange={(e) => setS((p) => ({ ...p, business: { ...p.business, social: p.business.social.map((y, j) => (j === i ? { ...y, href: e.target.value } : y)) } }))} />
                <button style={btn} onClick={() => setS((p) => ({ ...p, business: { ...p.business, social: p.business.social.filter((_, j) => j !== i) } }))}>Remove</button>
              </div>
            ))}
            <button style={btn} onClick={() => setS((p) => ({ ...p, business: { ...p.business, social: [...p.business.social, { label: "", href: "" }] } }))}>+ Add social link</button>
          </div>
        </div>
      )}

      {tab === "Colors" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={card}>
            <p style={{ fontWeight: 700, marginBottom: 4 }}>Pick a color scheme</p>
            <p style={{ color: C.muted, fontSize: 14, marginBottom: 14 }}>Tap one to try it. You can fine-tune any color below.</p>
            <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
              {SCHEMES.map((sc) => {
                const on = t.scheme === sc.id;
                return (
                  <button key={sc.id} onClick={() => setTheme({ scheme: sc.id, colors: { ...sc.colors } })} aria-pressed={on}
                    style={{ textAlign: "left", padding: 10, borderRadius: 10, background: "#fff", cursor: "pointer", border: on ? `3px solid ${C.brand}` : `1px solid ${C.line}` }}>
                    <div style={{ display: "flex", height: 34, borderRadius: 6, overflow: "hidden", border: "1px solid #0001" }}>
                      {[sc.colors.dark, sc.colors.primary, sc.colors.accent, sc.colors.surface, sc.colors.background].map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
                    </div>
                    <div style={{ marginTop: 8, fontWeight: 600, fontSize: 14 }}>{on ? "✓ " : ""}{sc.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
          <div style={card}>
            <p style={{ fontWeight: 700, marginBottom: 12 }}>Customize {t.scheme === "custom" && <span style={{ color: C.muted, fontWeight: 500 }}>(custom scheme)</span>}</p>
            <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
              {colorLabels.map(([k, label, hint]) => (
                <Field key={k} label={label} hint={hint}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input type="color" aria-label={label} value={isHex(t.colors[k]) ? t.colors[k] : "#000000"} onChange={(e) => setColor(k, e.target.value)} style={{ width: 52, height: 42, padding: 2, border: "1px solid #d9ccb6", borderRadius: 8, background: "#fff" }} />
                    <input style={input} value={t.colors[k]} onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setS((p) => ({ ...p, theme: { ...p.theme, scheme: "custom", colors: { ...p.theme.colors, [k]: v } } })); }} onBlur={(e) => { if (!isHex(e.target.value)) setColor(k, SCHEMES[0].colors[k]); }} />
                  </div>
                </Field>
              ))}
            </div>
            {textContrast < 4.5 && <p style={{ color: "#b42318", fontWeight: 600, marginTop: 12 }}>Text is hard to read on this background. Pick a darker text color or a lighter page background.</p>}
            <div style={{ marginTop: 16 }}>
              <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>Corners</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {([["sharp", "Sharp"], ["soft", "Soft"], ["round", "Round"]] as [Corners, string][]).map(([v, l]) => (
                  <button key={v} style={t.corners === v ? btnPrimary : btn} onClick={() => setTheme({ corners: v })}>{l}</button>
                ))}
              </div>
            </div>
          </div>
          <ThemePreview theme={t} name={s.business.name} />
        </div>
      )}

      {tab === "Fonts" && (
        <div style={{ display: "grid", gap: 20 }}>
          {([["Heading font", HEADING_FONTS, "headingFont"], ["Body font", BODY_FONTS, "bodyFont"]] as const).map(([title, list, key]) => (
            <div key={key} style={card}>
              <p style={{ fontWeight: 700, marginBottom: 12 }}>{title}</p>
              <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
                {list.map((f) => {
                  const on = t[key] === f.id;
                  return (
                    <button key={f.id} onClick={() => setTheme({ [key]: f.id })} aria-pressed={on}
                      style={{ textAlign: "left", padding: 14, borderRadius: 10, background: "#fff", cursor: "pointer", border: on ? `3px solid ${C.brand}` : `1px solid ${C.line}` }}>
                      <div style={{ fontFamily: f.stack, fontSize: key === "headingFont" ? 24 : 16, lineHeight: 1.25 }}>{key === "headingFont" ? "Quality craftsmanship" : "We reface, refinish and install, start to finish."}</div>
                      <div style={{ marginTop: 6, fontSize: 12, color: C.muted }}>{on ? "✓ " : ""}{f.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <ThemePreview theme={t} name={s.business.name} />
        </div>
      )}

      {tab === "Services" && (
        <div style={{ display: "grid", gap: 14 }}>
          <p style={{ color: C.muted }}>Used by the Services block (when set to "Site Settings") and the quote form's service list.</p>
          {s.services.map((x, i) => {
            const upd = (patch: Partial<ServiceItem>) => setServices((l) => l.map((y, j) => (j === i ? { ...y, ...patch } : y)));
            return (
              <div key={i} style={{ ...card, display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
                <Field label="Service name"><input style={input} value={x.title} onChange={(e) => upd({ title: e.target.value })} /></Field>
                <Field label="Icon">
                  <select style={input} value={x.icon} onChange={(e) => upd({ icon: e.target.value })}>
                    {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                <Field label="Link to page (optional)" hint="e.g. /our-services/"><input style={input} value={x.href} onChange={(e) => upd({ href: e.target.value })} /></Field>
                <div style={{ gridColumn: "1 / -1" }}><Field label="Description"><textarea style={{ ...input, minHeight: 70 }} value={x.description} onChange={(e) => upd({ description: e.target.value })} /></Field></div>
                <div style={{ display: "flex", gap: 8, gridColumn: "1 / -1" }}>
                  <button style={btn} disabled={i === 0} onClick={() => setServices((l) => { const c = [...l]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })}>↑ Up</button>
                  <button style={btn} disabled={i === s.services.length - 1} onClick={() => setServices((l) => { const c = [...l]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; return c; })}>↓ Down</button>
                  <button style={{ ...btn, borderColor: "#b42318", color: "#b42318" }} onClick={() => setServices((l) => l.filter((_, j) => j !== i))}>Delete</button>
                </div>
              </div>
            );
          })}
          <div><button style={btnPrimary} onClick={() => setServices((l) => [...l, { title: "New service", description: "", icon: "hammer", href: "" }])}>+ Add service</button></div>
        </div>
      )}

      {tab === "Locations" && (
        <div style={card}>
          <Field label={`Locations you serve (${parseLocations(s.locations).length})`} hint='One per line. To link a town to its own page: "Springfield | /springfield-ma/". Shown in the footer list.'>
            <textarea style={{ ...input, minHeight: 360, fontFamily: "ui-monospace, monospace" }} value={s.locations} onChange={(e) => setS((p) => ({ ...p, locations: e.target.value }))} />
          </Field>
        </div>
      )}

      <div style={{ marginTop: 24 }}><button style={btnPrimary} onClick={save} disabled={saving}>{saving ? "Saving..." : "Save settings"}</button></div>
    </div>
  );
}
