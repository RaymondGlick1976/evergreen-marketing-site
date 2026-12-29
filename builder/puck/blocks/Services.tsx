import type { ComponentConfig } from "@puckeditor/core";
import { ArrowRight, Hammer } from "lucide-react";
import { ICONS, ICON_NAMES } from "../icons";
import { useSite } from "@/builder/components/SiteContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { backgroundField, columnsField, imageField } from "../fields";
import { linkify, Section, SectionHeading, gridCols, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type ServicesProps = {
  heading: string;
  intro: string;
  columns: number;
  background: Bg;
  /** "settings" (default for new blocks) = use the Services list from Site Settings. Missing = custom. */
  source?: "settings" | "custom";
  items: { title: string; description: string; icon: string; linkLabel: string; linkHref: string }[];
  /** Optional photos shown in a row below the cards (e.g. product or profile photos). */
  photos?: { src: string; alt: string; caption: string }[];
};

export const Services: ComponentConfig<ServicesProps> = {
  label: "Services",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    columns: columnsField([2, 3, 4]),
    background: backgroundField,
    source: {
      type: "radio",
      label: "Where do the services come from?",
      options: [
        { label: "Site Settings", value: "settings" },
        { label: "Custom (edit below)", value: "custom" },
      ],
    },
    items: {
      type: "array",
      label: "Services",
      getItemSummary: (i) => i.title || "Service",
      defaultItemProps: { title: "New service", description: "Describe this service.", icon: "hammer", linkLabel: "", linkHref: "" },
      arrayFields: {
        title: { type: "text", label: "Title" },
        description: { type: "textarea", label: "Description" },
        icon: {
          type: "select",
          label: "Icon",
          options: ICON_NAMES.map((k) => ({ label: k, value: k })),
        },
        linkLabel: { type: "text", label: "Link label (blank = no link)" },
        linkHref: { type: "text", label: "Link URL" },
      },
    },
    photos: {
      type: "array",
      label: "Photos below the cards (optional)",
      getItemSummary: (i) => i.caption || i.alt || "Photo",
      defaultItemProps: { src: "/images/gallery-1.svg", alt: "Describe this photo", caption: "" },
      arrayFields: {
        src: imageField("Photo"),
        alt: { type: "text", label: "Alt text (describe the photo)" },
        caption: { type: "text", label: "Caption (optional)" },
      },
    },
  },
  defaultProps: {
    heading: "Our services",
    intro: "",
    columns: 3,
    background: "white",
    source: "settings",
    items: [],
    photos: [],
  },
  render: (props) => <ServicesView {...props} />,
};

function ServicesView({ heading, intro, columns, background, source, items, photos }: ServicesProps) {
  const site = useSite();
  const list = source === "settings" ? site.services.map((x) => ({ title: x.title, description: x.description, icon: x.icon, linkLabel: x.href ? "Learn more" : "", linkHref: x.href })) : items;
  return (
    <Section bg={background} id="services">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <div className={cn("grid gap-6", gridCols[columns] ?? gridCols[3])}>
        {list?.map((item, i) => {
          const Icon = ICONS[item.icon] ?? Hammer;
          return (
            <Card key={i} className={cn("h-full", isDark(background) && "border-white/10 bg-white/5 text-white")}>
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className={cn("text-base leading-relaxed", isDark(background) && "text-white/75")}>{linkify(item.description)}</CardDescription>
                {item.linkLabel && (
                  <a href={item.linkHref} className="mt-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                    {item.linkLabel} <ArrowRight className="h-4 w-4" />
                  </a>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      {!!photos?.length && (
        <div className={cn("mx-auto mt-10 grid max-w-4xl gap-6 md:mt-14", photos.length > 1 ? "sm:grid-cols-2" : "max-w-xl")}>
          {photos.map((photo, i) => (
            <figure key={i} className={cn("overflow-hidden rounded-xl border bg-card shadow-sm", isDark(background) && "border-white/10 bg-white/5")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt={photo.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              {photo.caption && <figcaption className={cn("px-4 py-3 text-center text-sm font-semibold", isDark(background) && "text-white")}>{photo.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </Section>
  );
}
