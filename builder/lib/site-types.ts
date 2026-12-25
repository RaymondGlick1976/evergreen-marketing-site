import { DEFAULT_GRADIENT, DEFAULT_THEME, isHex, type Theme } from "./themes.ts";

export type ServiceItem = { title: string; description: string; icon: string; href: string };
export type SiteSettings = {
  business: {
    name: string; tagline: string; logo: string; portalUrl: string; credit: string; adminUrl: string; phone: string; email: string;
    street: string; city: string; state: string; postalCode: string;
    hours: string; serviceArea: string; areaServed: string[]; url: string;
    social: { label: string; href: string }[];
  };
  theme: Theme;
  services: ServiceItem[];
  /** One town per line. Optional link: "Springfield | /springfield-ma/" */
  locations: string;
  /** Header menu, one item per line: "Label | /url/". Lines starting with "-" go in a dropdown under the item above. */
  menu: string;
};

export const DEFAULT_SITE: SiteSettings = {
  business: {
    name: "Your Business Name", tagline: "", logo: "", portalUrl: "", credit: "", adminUrl: "", phone: "", email: "",
    street: "", city: "", state: "", postalCode: "",
    hours: "", serviceArea: "", areaServed: [], url: "", social: [],
  },
  theme: DEFAULT_THEME,
  services: [],
  locations: "",
  menu: "",
};

const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);

/** Merges a possibly partial/old settings file over the defaults so new fields never break old files. */
export function mergeSite(input: unknown): SiteSettings {
  const i = (input && typeof input === "object" ? input : {}) as Record<string, any>;
  const b = (i.business ?? {}) as Record<string, any>;
  const t = (i.theme ?? {}) as Record<string, any>;
  const colors = { ...DEFAULT_THEME.colors };
  for (const k of Object.keys(colors) as (keyof typeof colors)[]) if (isHex(t.colors?.[k])) colors[k] = t.colors[k];
  const d = DEFAULT_SITE.business;
  return {
    business: {
      name: str(b.name, d.name), tagline: str(b.tagline), logo: str(b.logo), portalUrl: str(b.portalUrl), credit: str(b.credit), adminUrl: str(b.adminUrl), phone: str(b.phone), email: str(b.email),
      street: str(b.street), city: str(b.city), state: str(b.state), postalCode: str(b.postalCode),
      hours: str(b.hours), serviceArea: str(b.serviceArea), url: str(b.url),
      areaServed: Array.isArray(b.areaServed) ? b.areaServed.filter((x: unknown) => typeof x === "string" && x.trim()) : [],
      social: Array.isArray(b.social) ? b.social.map((s: any) => ({ label: str(s?.label), href: str(s?.href) })) : [],
    },
    theme: {
      scheme: str(t.scheme, DEFAULT_THEME.scheme),
      colors,
      headingFont: str(t.headingFont, DEFAULT_THEME.headingFont),
      bodyFont: str(t.bodyFont, DEFAULT_THEME.bodyFont),
      corners: ["sharp", "soft", "round"].includes(t.corners) ? t.corners : DEFAULT_THEME.corners,
      gradient: {
        enabled: t.gradient?.enabled === true,
        from: isHex(t.gradient?.from) ? t.gradient.from : DEFAULT_GRADIENT.from,
        to: isHex(t.gradient?.to) ? t.gradient.to : DEFAULT_GRADIENT.to,
        angle: typeof t.gradient?.angle === "number" ? Math.max(0, Math.min(360, t.gradient.angle)) : DEFAULT_GRADIENT.angle,
      },
    },
    services: Array.isArray(i.services)
      ? i.services.map((s: any) => ({ title: str(s?.title), description: str(s?.description), icon: str(s?.icon, "hammer"), href: str(s?.href) }))
      : [],
    locations: str(i.locations),
    menu: str(i.menu),
  };
}

export const fullAddress = (b: SiteSettings["business"]) =>
  [b.street, [b.city, [b.state, b.postalCode].filter(Boolean).join(" ")].filter(Boolean).join(", ")].filter(Boolean).join(", ");

export const parseLocations = (text: string) =>
  (text ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name, href] = l.split("|").map((x) => x.trim());
    return { name, href: href || "" };
  });

export type MenuItem = { label: string; href: string; children: { label: string; href: string }[] };

/** Parses the header menu text. "-" lines become dropdown links under the item above them. */
export const parseMenu = (text: string): MenuItem[] => {
  const items: MenuItem[] = [];
  for (const raw of (text ?? "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const child = line.startsWith("-");
    const [label, href] = line.replace(/^-\s*/, "").split("|").map((x) => x.trim());
    if (!label) continue;
    if (child && items.length) items[items.length - 1].children.push({ label, href: href || "" });
    else items.push({ label, href: href || "", children: [] });
  }
  return items;
};

/** Public site URL: Settings value, else SITE_URL / Netlify URL env, else localhost. */
export const siteUrl = (s: SiteSettings) =>
  (s.business.url || process.env.SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, "");
