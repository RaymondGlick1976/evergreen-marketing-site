import type { ComponentConfig } from "@puckeditor/core";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { backgroundField, imageField } from "../fields";
import { Section, SectionHeading, isDark, gridCols, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type PricingPlan = {
  name: string;
  description: string;
  price: string;
  period: string;
  note: string;
  features: string;
  ctaLabel: string;
  ctaHref: string;
  highlight: "yes" | "no";
  badge: string;
};

export type PricingProps = {
  anchor: string;
  heading: string;
  intro: string;
  columns: 1 | 2 | 3 | 4;
  background: Bg;
  plans: PricingPlan[];
  image: string;
  imageAlt: string;
  imageCaption: string;
};

export const Pricing: ComponentConfig<PricingProps> = {
  label: "Pricing",
  fields: {
    anchor: { type: "text", label: "Anchor id for links (no spaces, e.g. pricing)" },
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    columns: { type: "radio", label: "Columns", options: [1, 2, 3, 4].map((v) => ({ label: String(v), value: v as 1 | 2 | 3 | 4 })) },
    background: backgroundField,
    image: imageField("Graphic above the plans (blank = none)"),
    imageAlt: { type: "text", label: "Graphic description (for screen readers and Google)" },
    imageCaption: { type: "text", label: "Small note under the graphic (blank = hide)" },
    plans: {
      type: "array",
      label: "Plans",
      getItemSummary: (p) => p.name || "Plan",
      defaultItemProps: { name: "New plan", description: "", price: "$29", period: "/month", note: "", features: "First feature\nSecond feature", ctaLabel: "Get started", ctaHref: "#", highlight: "no", badge: "" },
      arrayFields: {
        name: { type: "text", label: "Plan name" },
        description: { type: "textarea", label: "Short description" },
        price: { type: "text", label: "Price (e.g. $29)" },
        period: { type: "text", label: "Price period (e.g. /month, one-time)" },
        note: { type: "text", label: "Note under price (e.g. or $240/year)" },
        features: { type: "textarea", label: "Features (one per line)" },
        ctaLabel: { type: "text", label: "Button label" },
        ctaHref: { type: "text", label: "Button link" },
        highlight: { type: "radio", label: "Highlight this plan", options: [{ label: "No", value: "no" }, { label: "Yes", value: "yes" }] },
        badge: { type: "text", label: "Badge (e.g. Best value)" },
      },
    },
  },
  defaultProps: {
    anchor: "pricing",
    heading: "Simple pricing",
    intro: "",
    columns: 3,
    background: "white",
    image: "",
    imageAlt: "",
    imageCaption: "",
    plans: [
      { name: "Starter", description: "Everything you need to begin.", price: "$29", period: "/month", note: "or $240/year", features: "First feature\nSecond feature\nThird feature", ctaLabel: "Get started", ctaHref: "#", highlight: "no", badge: "" },
    ],
  },
  render: ({ anchor, heading, intro, columns, background, plans, image, imageAlt, imageCaption }) => {
    const dark = isDark(background);
    return (
      <Section bg={background} id={anchor || undefined} className={!heading && !intro ? "pt-0 md:pt-0" : undefined}>
        <SectionHeading heading={heading} intro={intro} bg={background} />
        {image && (
          <figure className="mx-auto mb-10 max-w-3xl md:mb-14">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={imageAlt || ""} loading="lazy" className="h-auto w-full rounded-xl shadow-lg ring-1 ring-black/10" />
            {imageCaption && <figcaption className={cn("mt-3 text-center text-xs", isDark(background) ? "text-white/60" : "text-muted-foreground")}>{imageCaption}</figcaption>}
          </figure>
        )}
        <div className={cn("grid gap-6", gridCols[columns] ?? gridCols[3])}>
          {plans?.map((p, i) => {
            const hi = p.highlight === "yes";
            const features = (p.features || "").split("\n").map((f) => f.trim()).filter(Boolean);
            return (
              <article key={i} className={cn("relative flex flex-col rounded-xl border p-7", hi ? "border-primary bg-primary text-primary-foreground shadow-xl" : dark ? "border-white/15 bg-white/5" : "border-border bg-card text-card-foreground")}>
                {p.badge && <span className="absolute -top-3 right-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{p.badge}</span>}
                <h3 className="text-2xl font-bold">{p.name}</h3>
                {p.description && <p className={cn("mt-2 text-sm leading-relaxed", hi ? "opacity-90" : dark ? "text-white/75" : "text-muted-foreground")}>{p.description}</p>}
                <p className="mt-5 text-4xl font-bold">{p.price}<span className={cn("text-base font-normal", hi ? "opacity-80" : "text-muted-foreground")}> {p.period}</span></p>
                {p.note && <p className={cn("mt-1 text-sm", hi ? "opacity-80" : "text-muted-foreground")}>{p.note}</p>}
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {features.map((f) => (
                    <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{f}</li>
                  ))}
                </ul>
                {p.ctaLabel && (
                  <Button asChild size="lg" variant={hi ? "light" : "default"} className="mt-7">
                    <a href={p.ctaHref}>{p.ctaLabel}</a>
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      </Section>
    );
  },
};
