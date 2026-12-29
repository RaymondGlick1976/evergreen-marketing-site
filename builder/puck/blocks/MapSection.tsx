import type { ComponentConfig } from "@puckeditor/core";
import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { backgroundField } from "../fields";
import { Section, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";
import { useSite } from "@/builder/components/SiteContext";
import { fullAddress } from "@/builder/lib/site-types";

export type MapSectionProps = {
  heading: string;
  intro: string;
  query: string;
  embedUrl: string;
  zoom: number;
  mapType: "roadmap" | "satellite";
  height: "short" | "medium" | "tall";
  layout: "full" | "side";
  background: Bg;
  businessName: string;
  address: string;
  phone: string;
  hours: string;
  directionsLabel: string;
};

const heights = { short: "h-64", medium: "h-96", tall: "h-[32rem]" };

/**
 * Google Maps embed with no API key. Two ways to set the location:
 *  1. `query`: any address, town or business name (works for service-area pages too).
 *  2. `embedUrl`: paste the src from Google Maps > Share > Embed a map to show your Business Profile pin.
 */
export function mapSrc({ query, embedUrl, zoom, mapType }: Pick<MapSectionProps, "query" | "embedUrl" | "zoom" | "mapType">) {
  if (embedUrl && /^https:\/\/www\.google\.com\/maps\/embed/.test(embedUrl.trim())) return embedUrl.trim();
  return `https://www.google.com/maps?q=${encodeURIComponent(query || "United States")}&z=${zoom || 12}&t=${mapType === "satellite" ? "k" : "m"}&output=embed`;
}

export const MapSection: ComponentConfig<MapSectionProps> = {
  label: "Map",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    query: { type: "text", label: "Address or town to show (blank = from Site Settings)" },
    embedUrl: { type: "text", label: "Google embed URL (optional, overrides the above)" },
    zoom: { type: "number", label: "Zoom (3 = region, 12 = town, 16 = street)", min: 3, max: 20 },
    mapType: {
      type: "radio",
      label: "Map style",
      options: [
        { label: "Map", value: "roadmap" },
        { label: "Satellite", value: "satellite" },
      ],
    },
    height: {
      type: "select",
      label: "Map height",
      options: [
        { label: "Short", value: "short" },
        { label: "Medium", value: "medium" },
        { label: "Tall", value: "tall" },
      ],
    },
    layout: {
      type: "radio",
      label: "Layout",
      options: [
        { label: "Full width map", value: "full" },
        { label: "Details beside map", value: "side" },
      ],
    },
    background: backgroundField,
    businessName: { type: "text", label: "Business name (blank = from Site Settings)" },
    address: { type: "text", label: "Address to display (blank = from Site Settings)" },
    phone: { type: "text", label: "Phone (blank = from Site Settings)" },
    hours: { type: "text", label: "Hours (blank = from Site Settings)" },
    directionsLabel: { type: "text", label: "Directions button label (blank = hide)" },
  },
  defaultProps: {
    heading: "Where we work",
    intro: "",
    query: "",
    embedUrl: "",
    zoom: 10,
    mapType: "roadmap",
    height: "medium",
    layout: "side",
    background: "white",
    businessName: "",
    address: "",
    phone: "",
    hours: "",
    directionsLabel: "Get directions",
  },
  render: (props) => <MapView {...props} />,
};

function MapView({ heading, intro, query: queryProp, embedUrl, zoom, mapType, height, layout, background, businessName: nameProp, address: addressProp, phone: phoneProp, hours: hoursProp, directionsLabel }: MapSectionProps) {
    const { business } = useSite();
    const businessName = nameProp || business.name;
    const address = addressProp || fullAddress(business);
    const phone = phoneProp || business.phone;
    const hours = hoursProp || business.hours;
    const query = queryProp || address || [business.city, business.state].filter(Boolean).join(", ");
    const dark = isDark(background);
    const hasDetails = !!(businessName || address || phone || hours || directionsLabel);
    const map = (
      <div className={cn("w-full overflow-hidden rounded-xl border bg-muted shadow-md", heights[height] ?? heights.medium)}>
        <iframe
          title={`Map of ${query || "our location"}`}
          src={mapSrc({ query, embedUrl, zoom, mapType })}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    );
    const details = hasDetails && (
      <div className={cn("space-y-4", layout === "side" && "lg:pr-4")}>
        {businessName && <p className="font-[family-name:var(--site-font-heading)] text-2xl font-bold">{businessName}</p>}
        <ul className="space-y-3">
          {address && (
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> <span>{address}</span>
            </li>
          )}
          {phone && (
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="hover:underline">{phone}</a>
            </li>
          )}
          {hours && (
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> <span>{hours}</span>
            </li>
          )}
        </ul>
        {directionsLabel && (
          <Button asChild>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address || query)}`} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" /> {directionsLabel}
            </a>
          </Button>
        )}
      </div>
    );
    return (
      <Section bg={background} id="map">
        {(heading || intro) && (
          <div className="mb-8 max-w-3xl md:mb-10">
            {heading && <h2 className="text-3xl font-bold md:text-4xl">{heading}</h2>}
            {intro && <p className={cn("mt-4 text-lg leading-relaxed", dark ? "text-white/80" : "text-muted-foreground")}>{intro}</p>}
          </div>
        )}
        {layout === "side" && details ? (
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <div>{details}</div>
            <div className="lg:col-span-2">{map}</div>
          </div>
        ) : (
          <div className="space-y-6">
            {map}
            {details}
          </div>
        )}
      </Section>
    );
}
