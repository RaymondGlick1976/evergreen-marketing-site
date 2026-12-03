import { DEFAULT_THEME, isHex, type Theme } from "./themes";

export type ServiceItem = { title: string; description: string; icon: string; href: string };
export type SiteSettings = {
  business: {
    name: string; tagline: string; phone: string; email: string;
    street: string; city: string; state: string; postalCode: string;
    hours: string; serviceArea: string; areaServed: string[]; url: string;
    social: { label: string; href: string }[];
  };
  theme: Theme;
  services: ServiceItem[];
  /** One town per line. Optional link: "Springfield | /springfield-ma/" */
  locations: string;
};

export const DEFAULT_SITE: SiteSettings = {
  business: {
    name: "Your Business Name", tagline: "", phone: "", email: "",
    street: "", city: "", state: "", postalCode: "",
    hours: "", serviceArea: "", areaServed: [], url: "", social: [],
  },
  theme: DEFAULT_THEME,
  services: [],
  locations: "",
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
      name: str(b.name, d.name), tagline: str(b.tagline), phone: str(b.phone), email: str(b.email),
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
    },
    services: Array.isArray(i.services)
      ? i.services.map((s: any) => ({ title: str(s?.title), description: str(s?.description), icon: str(s?.icon, "hammer"), href: str(s?.href) }))
      : [],
    locations: str(i.locations),
  };
}

export const fullAddress = (b: SiteSettings["business"]) =>
  [b.street, [b.city, [b.state, b.postalCode].filter(Boolean).join(" ")].filter(Boolean).join(", ")].filter(Boolean).join(", ");

export const parseLocations = (text: string) =>
  (text ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name, href] = l.split("|").map((x) => x.trim());
    return { name, href: href || "" };
  });

/** Public site URL: Settings value, else SITE_URL / Netlify URL env, else localhost. */
export const siteUrl = (s: SiteSettings) =>
  (s.business.url || process.env.SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, "");
