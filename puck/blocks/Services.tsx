import type { ComponentConfig } from "@puckeditor/core";
import { ArrowRight, Hammer } from "lucide-react";
import { ICONS, ICON_NAMES } from "../icons";
import { useSite } from "@/components/SiteContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { backgroundField, columnsField, imageField } from "../fields";
import { Section, SectionHeading, gridCols, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type ServicesProps = {
  heading: string;
  intro: string;
  columns: number;
  background: Bg;
  /** "settings" (default for new blocks) = use the Services list from Site Settings. Missing = custom. */
  source?: "settings" | "custom";
  items: { title: string; description: string; icon: string; linkLabel: string; linkHref: string }[];
  image: string;
  imageAlt: string;
  imageCaption: string;
  image2: string;
  image2Alt: string;
  image2Caption: string;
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
    image: imageField("Graphic above the cards (blank = none)"),
    imageAlt: { type: "text", label: "Graphic description (for screen readers and Google)" },
    imageCaption: { type: "text", label: "Small note under the graphic (blank = hide)" },
    image2: imageField("Second graphic, shown under the first (blank = none)"),
    image2Alt: { type: "text", label: "Second graphic description (for screen readers and Google)" },
    image2Caption: { type: "text", label: "Small note under the second graphic (blank = hide)" },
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
  },
  defaultProps: {
    heading: "Our services",
    intro: "",
    columns: 3,
    background: "white",
    source: "settings",
    items: [],
    image: "",
    imageAlt: "",
    imageCaption: "",
    image2: "",
    image2Alt: "",
    image2Caption: "",
  },
  render: (props) => <ServicesView {...props} />,
};

function ServicesView({ heading, intro, columns, background, source, items, image, imageAlt, imageCaption, image2, image2Alt, image2Caption }: ServicesProps) {
  const site = useSite();
  const list = source === "settings" ? site.services.map((x) => ({ title: x.title, description: x.description, icon: x.icon, linkLabel: x.href ? "Learn more" : "", linkHref: x.href })) : items;
  const graphics = [
    { src: image, alt: imageAlt, caption: imageCaption },
    { src: image2, alt: image2Alt, caption: image2Caption },
  ].filter((g) => g.src);
  return (
    <Section bg={background} id="services">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      {graphics.length > 0 && (
        <div className={cn("mx-auto max-w-4xl space-y-8 md:space-y-10", list?.length ? "mb-10 md:mb-14" : "")}>
          {graphics.map((g, i) => (
            <figure key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt={g.alt || ""} loading="lazy" className="h-auto w-full rounded-xl shadow-lg ring-1 ring-black/10" />
              {g.caption && <figcaption className={cn("mt-3 text-center text-xs", isDark(background) ? "text-white/60" : "text-muted-foreground")}>{g.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      <div className={cn("grid gap-6", gridCols[columns] ?? gridCols[3], !list?.length && "hidden")}>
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
                <CardDescription className={cn("text-base leading-relaxed", isDark(background) && "text-white/75")}>{item.description}</CardDescription>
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
    </Section>
  );
}
