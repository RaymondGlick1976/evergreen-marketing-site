// Color schemes, fonts and helpers. Client-safe (no fs). Used by the settings page, layout and blocks.

export type ThemeColors = { primary: string; accent: string; background: string; text: string; surface: string; dark: string };
export type Scheme = { id: string; name: string; colors: ThemeColors };

export const SCHEMES: Scheme[] = [
  { id: "walnut-forest", name: "Walnut & Forest", colors: { primary: "#7a4a21", accent: "#2f5d50", background: "#fcfaf6", text: "#2b2118", surface: "#f3ece0", dark: "#2b2118" } },
  { id: "navy-gold", name: "Navy & Gold", colors: { primary: "#1f3a5f", accent: "#c9a227", background: "#fbfcfe", text: "#14202e", surface: "#eef2f7", dark: "#14263d" } },
  { id: "classic-blue", name: "Classic Blue", colors: { primary: "#1d4ed8", accent: "#0f766e", background: "#ffffff", text: "#0f172a", surface: "#eff6ff", dark: "#0f1b3d" } },
  { id: "charcoal-orange", name: "Charcoal & Orange", colors: { primary: "#e0641b", accent: "#334155", background: "#ffffff", text: "#1c1917", surface: "#f5f5f4", dark: "#1c1917" } },
  { id: "sage-cream", name: "Sage & Cream", colors: { primary: "#4d6b57", accent: "#b4793a", background: "#fbfaf5", text: "#25302a", surface: "#eef0e6", dark: "#26332b" } },
  { id: "barn-red", name: "Barn Red", colors: { primary: "#9b2c2c", accent: "#44403c", background: "#fffaf7", text: "#2a1d1a", surface: "#f6ebe4", dark: "#2a1d1a" } },
  { id: "slate-teal", name: "Slate & Teal", colors: { primary: "#0f766e", accent: "#475569", background: "#fafcfc", text: "#0f1f26", surface: "#e8f1f2", dark: "#12262c" } },
  { id: "black-gold", name: "Black & Gold", colors: { primary: "#b8892b", accent: "#1c1c1c", background: "#fffdf8", text: "#1a1a1a", surface: "#f4efe3", dark: "#151515" } },
  { id: "forest-green", name: "Forest Green", colors: { primary: "#2f6b3f", accent: "#8a5a2b", background: "#fbfdf9", text: "#1b2a1f", surface: "#eaf3e6", dark: "#16281b" } },
  { id: "burgundy-blush", name: "Burgundy & Blush", colors: { primary: "#7b2d45", accent: "#b5838d", background: "#fffafb", text: "#2b1a20", surface: "#f8e9ed", dark: "#2b1420" } },
  { id: "ocean", name: "Ocean", colors: { primary: "#0369a1", accent: "#f59e0b", background: "#fbfeff", text: "#0c2233", surface: "#e6f3fa", dark: "#0b2a3f" } },
  { id: "copper-stone", name: "Copper & Stone", colors: { primary: "#b4572c", accent: "#3f6c6a", background: "#fbf9f6", text: "#2a2320", surface: "#efe9e1", dark: "#2e2724" } },
  { id: "modern-mono", name: "Modern Mono", colors: { primary: "#111827", accent: "#2563eb", background: "#ffffff", text: "#111827", surface: "#f3f4f6", dark: "#0b0f19" } },
  { id: "harvest", name: "Harvest", colors: { primary: "#c2410c", accent: "#4d7c0f", background: "#fffbf5", text: "#2b1d10", surface: "#faefdc", dark: "#2b1d10" } },
  { id: "lavender-studio", name: "Lavender Studio", colors: { primary: "#6d4aa6", accent: "#d97706", background: "#fcfbff", text: "#231a33", surface: "#f0ebf9", dark: "#211734" } },
  { id: "rose-gray", name: "Soft Gray & Rose", colors: { primary: "#be4a5a", accent: "#64748b", background: "#fcfcfd", text: "#1f2430", surface: "#f1f2f5", dark: "#1f2430" } },
];

export type FontOption = { id: string; label: string; stack: string; google?: string };

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export const HEADING_FONTS: FontOption[] = [
  { id: "georgia", label: "Georgia (classic serif)", stack: SERIF },
  { id: "playfair", label: "Playfair Display", stack: `'Playfair Display', ${SERIF}`, google: "Playfair+Display:wght@400;600;700" },
  { id: "merriweather", label: "Merriweather", stack: `'Merriweather', ${SERIF}`, google: "Merriweather:wght@400;700" },
  { id: "lora", label: "Lora", stack: `'Lora', ${SERIF}`, google: "Lora:wght@400;600;700" },
  { id: "baskerville", label: "Libre Baskerville", stack: `'Libre Baskerville', ${SERIF}`, google: "Libre+Baskerville:wght@400;700" },
  { id: "cormorant", label: "Cormorant Garamond", stack: `'Cormorant Garamond', ${SERIF}`, google: "Cormorant+Garamond:wght@500;600;700" },
  { id: "dm-serif", label: "DM Serif Display", stack: `'DM Serif Display', ${SERIF}`, google: "DM+Serif+Display" },
  { id: "fraunces", label: "Fraunces", stack: `'Fraunces', ${SERIF}`, google: "Fraunces:wght@500;600;700" },
  { id: "roboto-slab", label: "Roboto Slab", stack: `'Roboto Slab', ${SERIF}`, google: "Roboto+Slab:wght@400;600;700" },
  { id: "montserrat", label: "Montserrat", stack: `'Montserrat', ${SANS}`, google: "Montserrat:wght@500;600;700" },
  { id: "poppins", label: "Poppins", stack: `'Poppins', ${SANS}`, google: "Poppins:wght@500;600;700" },
  { id: "raleway", label: "Raleway", stack: `'Raleway', ${SANS}`, google: "Raleway:wght@500;600;700" },
  { id: "oswald", label: "Oswald (bold, condensed)", stack: `'Oswald', ${SANS}`, google: "Oswald:wght@500;600;700" },
  { id: "bebas", label: "Bebas Neue (all caps)", stack: `'Bebas Neue', ${SANS}`, google: "Bebas+Neue" },
];

export const BODY_FONTS: FontOption[] = [
  { id: "system", label: "System default", stack: SANS },
  { id: "inter", label: "Inter", stack: `'Inter', ${SANS}`, google: "Inter:wght@400;500;600;700" },
  { id: "open-sans", label: "Open Sans", stack: `'Open Sans', ${SANS}`, google: "Open+Sans:wght@400;500;600;700" },
  { id: "lato", label: "Lato", stack: `'Lato', ${SANS}`, google: "Lato:wght@400;700" },
  { id: "roboto", label: "Roboto", stack: `'Roboto', ${SANS}`, google: "Roboto:wght@400;500;700" },
  { id: "source-sans", label: "Source Sans 3", stack: `'Source Sans 3', ${SANS}`, google: "Source+Sans+3:wght@400;600;700" },
  { id: "nunito", label: "Nunito (friendly)", stack: `'Nunito', ${SANS}`, google: "Nunito:wght@400;600;700" },
  { id: "work-sans", label: "Work Sans", stack: `'Work Sans', ${SANS}`, google: "Work+Sans:wght@400;500;600;700" },
  { id: "dm-sans", label: "DM Sans", stack: `'DM Sans', ${SANS}`, google: "DM+Sans:wght@400;500;700" },
  { id: "mulish", label: "Mulish", stack: `'Mulish', ${SANS}`, google: "Mulish:wght@400;600;700" },
];

export type Corners = "sharp" | "soft" | "round";
/** Gradient used for the hero and other dark sections when enabled (otherwise they use the solid dark color). */
export type Gradient = { enabled: boolean; from: string; to: string; angle: number };
export type Theme = { scheme: string; colors: ThemeColors; headingFont: string; bodyFont: string; corners: Corners; gradient: Gradient };

export const DEFAULT_GRADIENT: Gradient = { enabled: false, from: SCHEMES[0].colors.dark, to: SCHEMES[0].colors.primary, angle: 135 };
export const DEFAULT_THEME: Theme = { scheme: "walnut-forest", colors: { ...SCHEMES[0].colors }, headingFont: "georgia", bodyFont: "system", corners: "soft", gradient: { ...DEFAULT_GRADIENT } };

export const GRADIENT_PRESETS: { name: string; from: string; to: string; angle: number }[] = [
  { name: "Charcoal to forest green", from: "#141414", to: "#2a4a0a", angle: 135 },
  { name: "Charcoal to steel", from: "#1c1c1c", to: "#4a5560", angle: 135 },
  { name: "Midnight blue", from: "#0f172a", to: "#1e3a5f", angle: 160 },
  { name: "Deep walnut", from: "#2b2118", to: "#6b4423", angle: 135 },
  { name: "Burgundy", from: "#2b1420", to: "#7b2d45", angle: 135 },
  { name: "Charcoal to orange", from: "#1c1917", to: "#9a3d0c", angle: 135 },
];

export const gradientCss = (g: Gradient) => `linear-gradient(${Math.round(g.angle)}deg, ${g.from}, ${g.to})`;

// ---- color helpers ----
export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (c: number[]) => "#" + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return toHex(x.map((v, i) => v * (1 - t) + y[i] * t));
};
export const luminance = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
export const readableOn = (bg: string) => (contrast(bg, "#ffffff") >= contrast(bg, "#161616") ? "#ffffff" : "#161616");

export const fontById = (list: FontOption[], id: string) => list.find((f) => f.id === id) ?? list[0];

/** CSS custom properties that drive the whole site's look. */
export function themeVars(theme: Theme): Record<string, string> {
  const c = theme.colors;
  const radius = { sharp: "0.25rem", soft: "0.75rem", round: "1.25rem" }[theme.corners] ?? "0.75rem";
  return {
    "--primary": c.primary,
    "--primary-foreground": readableOn(c.primary),
    "--accent": c.accent,
    "--accent-foreground": readableOn(c.accent),
    "--background": c.background,
    "--foreground": c.text,
    "--card": mix(c.background, "#ffffff", 0.6),
    "--card-foreground": c.text,
    "--secondary": c.surface,
    "--secondary-foreground": c.text,
    "--muted": mix(c.surface, c.text, 0.04),
    "--muted-foreground": mix(c.text, c.background, 0.32),
    "--border": mix(c.background, c.text, 0.14),
    "--input": mix(c.background, c.text, 0.22),
    "--ring": c.primary,
    "--dark": c.dark,
    "--dark-deep": mix(c.dark, "#000000", 0.3),
    "--dark-bg": theme.gradient?.enabled ? gradientCss(theme.gradient) : c.dark,
    "--radius": radius,
    "--site-font-heading": fontById(HEADING_FONTS, theme.headingFont).stack,
    "--site-font-body": fontById(BODY_FONTS, theme.bodyFont).stack,
  };
}

export const themeCss = (theme: Theme) =>
  ":root:root{" + Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`).join(";") + "}";

/** Google Fonts stylesheet URL for the chosen fonts (null when both are system fonts). */
export function fontsHref(theme: Theme, extra: FontOption[] = []): string | null {
  const specs = [fontById(HEADING_FONTS, theme.headingFont), fontById(BODY_FONTS, theme.bodyFont), ...extra]
    .map((f) => f.google)
    .filter((g): g is string => !!g);
  const unique = [...new Set(specs)];
  return unique.length ? `https://fonts.googleapis.com/css2?${unique.map((s) => `family=${s}`).join("&")}&display=swap` : null;
}
