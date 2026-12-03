import type { ComponentConfig } from "@puckeditor/core";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { useSite } from "@/components/SiteContext";
import { fullAddress, parseLocations } from "@/lib/site-types";

export type FooterProps = {
  businessName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  serviceArea: string;
  hours: string;
  columns: { title: string; links: { label: string; href: string }[] }[];
  socials: { label: string; href: string }[];
  locationsHeading?: string;
  locations?: string;
  copyright: string;
};

const SETTINGS_HINT = "(blank = from Site Settings)";

export const Footer: ComponentConfig<FooterProps> = {
  label: "Footer",
  fields: {
    businessName: { type: "text", label: `Business name ${SETTINGS_HINT}` },
    tagline: { type: "textarea", label: `Tagline ${SETTINGS_HINT}` },
    phone: { type: "text", label: `Phone ${SETTINGS_HINT}` },
    email: { type: "text", label: `Email ${SETTINGS_HINT}` },
    address: { type: "text", label: `Address ${SETTINGS_HINT}` },
    serviceArea: { type: "textarea", label: `Service area ${SETTINGS_HINT}` },
    hours: { type: "text", label: `Hours ${SETTINGS_HINT}` },
    columns: {
      type: "array",
      label: "Link columns",
      getItemSummary: (i) => i.title || "Column",
      defaultItemProps: { title: "Links", links: [{ label: "Home", href: "/" }] },
      arrayFields: {
        title: { type: "text", label: "Column title" },
        links: {
          type: "array",
          label: "Links",
          getItemSummary: (i) => i.label || "Link",
          defaultItemProps: { label: "Link", href: "/" },
          arrayFields: { label: { type: "text", label: "Label" }, href: { type: "text", label: "URL" } },
        },
      },
    },
    socials: {
      type: "array",
      label: `Social links (none = from Site Settings)`,
      getItemSummary: (i) => i.label || "Social",
      defaultItemProps: { label: "Facebook", href: "https://facebook.com/" },
      arrayFields: { label: { type: "text", label: "Label" }, href: { type: "text", label: "URL" } },
    },
    locationsHeading: { type: "text", label: "Locations heading (blank = hide list)" },
    locations: { type: "textarea", label: "Locations, one per line (blank = from Site Settings)" },
    copyright: { type: "text", label: "Copyright line (blank = auto year + name)" },
  },
  defaultProps: {
    businessName: "",
    tagline: "",
    phone: "",
    email: "",
    address: "",
    serviceArea: "",
    hours: "",
    columns: [
      { title: "Company", links: [{ label: "Home", href: "/" }, { label: "Get a Quote", href: "/#quote" }] },
    ],
    socials: [],
    locationsHeading: "Areas we serve",
    locations: "",
    copyright: "",
  },
  render: (props) => <FooterView {...props} />,
};

function FooterView(p: FooterProps) {
  const { business } = useSite();
  const site = useSite();
  const businessName = p.businessName || business.name;
  const tagline = p.tagline || business.tagline;
  const phone = p.phone || business.phone;
  const email = p.email || business.email;
  const address = p.address || fullAddress(business);
  const serviceArea = p.serviceArea || business.serviceArea;
  const hours = p.hours || business.hours;
  const socials = p.socials?.length ? p.socials : business.social;
  const heading = p.locationsHeading ?? "Areas we serve";
  const towns = heading ? parseLocations(p.locations || site.locations) : [];
  return (
    <footer className="bg-[var(--dark-deep)] text-white/85">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-2 md:px-8 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="font-[family-name:var(--site-font-heading)] text-2xl font-bold text-white">{businessName}</p>
          {tagline && <p className="mt-3 max-w-md leading-relaxed">{tagline}</p>}
          <ul className="mt-5 space-y-2 text-sm">
            {phone && (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-amber-300" /> <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="hover:underline">{phone}</a>
              </li>
            )}
            {email && (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-amber-300" /> <a href={`mailto:${email}`} className="hover:underline">{email}</a>
              </li>
            )}
            {address && (
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-amber-300" /> {address}
              </li>
            )}
            {hours && (
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-300" /> {hours}
              </li>
            )}
          </ul>
          {serviceArea && <p className="mt-4 text-sm text-white/65">{serviceArea}</p>}
        </div>
        {p.columns?.map((col, i) => (
          <nav key={i} aria-label={col.title}>
            <p className="mb-3 text-sm font-bold uppercase tracking-wider text-white">{col.title}</p>
            <ul className="space-y-2 text-sm">
              {col.links?.map((l, j) => (
                <li key={j}>
                  <a href={l.href} className="hover:text-white hover:underline">{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      {towns.length > 0 && (
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-5 py-10 md:px-8">
            <p className="mb-4 text-sm font-bold uppercase tracking-wider text-white">{heading}</p>
            <ul className="columns-2 gap-6 text-sm sm:columns-3 lg:columns-4 xl:columns-5">
              {towns.map((t, i) => (
                <li key={i} className="mb-1.5 break-inside-avoid">
                  {t.href ? <a href={t.href} className="hover:text-white hover:underline">{t.name}</a> : <span>{t.name}</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-sm text-white/60 md:flex-row md:px-8">
          <p>{p.copyright || `© ${new Date().getFullYear()} ${businessName}. All rights reserved.`}</p>
          {socials?.length > 0 && (
            <ul className="flex gap-4">
              {socials.map((s, i) => (
                <li key={i}>
                  <a href={s.href} className="hover:text-white hover:underline" target="_blank" rel="noopener noreferrer">{s.label}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
