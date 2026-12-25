import type { ComponentConfig } from "@puckeditor/core";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { backgroundField, imageField } from "../fields";
import { linkify, Section, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type ProductSeriesProps = {
  anchor: string;
  eyebrow: string;
  heading: string;
  intro: string;
  featuresHeading: string;
  features: { text: string }[];
  note: string;
  callout: string;
  ctaLabel: string;
  ctaHref: string;
  photos: { src: string; alt: string; caption: string }[];
  photoSide: "right" | "left";
  background: Bg;
};

/** One product line laid out like a brochure page: heading, standard features, a callout and a photo collage. */
export const ProductSeries: ComponentConfig<ProductSeriesProps> = {
  label: "Product series",
  fields: {
    anchor: { type: "text", label: "Link name for this section (e.g. cabins = /page/#cabins, optional)" },
    eyebrow: { type: "text", label: "Small text above the heading (optional)" },
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    featuresHeading: { type: "text", label: "List heading (e.g. Standard features)" },
    features: {
      type: "array",
      label: "Features",
      getItemSummary: (i) => i.text || "Feature",
      defaultItemProps: { text: "New feature" },
      arrayFields: { text: { type: "text", label: "Feature" } },
    },
    note: { type: "textarea", label: "Bold note under the list (optional)" },
    callout: { type: "text", label: "Highlight box (e.g. Rent-to-own available, optional)" },
    ctaLabel: { type: "text", label: "Button label (blank = no button)" },
    ctaHref: { type: "text", label: "Button link" },
    photos: {
      type: "array",
      label: "Photos (1 to 4)",
      getItemSummary: (i) => i.caption || i.alt || "Photo",
      defaultItemProps: { src: "/images/gallery-1.svg", alt: "Describe this photo", caption: "" },
      arrayFields: {
        src: imageField("Photo"),
        alt: { type: "text", label: "Alt text (describe the photo)" },
        caption: { type: "text", label: "Caption (optional)" },
      },
    },
    photoSide: {
      type: "radio",
      label: "Photos on the",
      options: [
        { label: "Right", value: "right" },
        { label: "Left", value: "left" },
      ],
    },
    background: backgroundField,
  },
  defaultProps: {
    anchor: "",
    eyebrow: "",
    heading: "Premium Series",
    intro: "",
    featuresHeading: "Standard features",
    features: [{ text: "First feature" }, { text: "Second feature" }, { text: "Third feature" }],
    note: "",
    callout: "",
    ctaLabel: "Get a Quote",
    ctaHref: "#quote",
    photos: [
      { src: "/images/gallery-1.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-2.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-3.svg", alt: "Describe this photo", caption: "" },
    ],
    photoSide: "right",
    background: "white",
  },
  render: ({ anchor, eyebrow, heading, intro, featuresHeading, features, note, callout, ctaLabel, ctaHref, photos, photoSide, background }) => {
    const dark = isDark(background);
    const pics = (photos ?? []).filter((p) => p.src).slice(0, 4);
    const id = anchor ? anchor.replace(/^#/, "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-") : undefined;
    return (
      <Section bg={background} id={id} className="scroll-mt-24">
        <div className={cn("grid items-start gap-10 md:gap-14", pics.length ? "lg:grid-cols-[1fr_1.15fr]" : "max-w-3xl")}>
          <div className={cn(photoSide === "left" && pics.length && "lg:order-2")}>
            {eyebrow && <p className={cn("mb-3 text-sm font-semibold uppercase tracking-[0.2em]", dark ? "text-white/70" : "text-primary")}>{eyebrow}</p>}
            <h2 className="text-3xl font-bold md:text-4xl">{heading}</h2>
            <div aria-hidden className="mt-4 h-1 w-16 rounded-full bg-primary" />
            {intro && <p className={cn("mt-5 text-lg leading-relaxed", dark ? "text-white/80" : "text-muted-foreground")}>{linkify(intro)}</p>}
            {callout && (
              <p className="mt-6 inline-block rounded-[var(--radius)] bg-[var(--accent)] px-5 py-3 text-base font-bold text-[var(--dark)] shadow-sm">{callout}</p>
            )}
            {!!features?.length && (
              <div className="mt-7">
                {featuresHeading && <h3 className={cn("mb-3 text-sm font-bold uppercase tracking-wider", dark ? "text-white/80" : "text-foreground/70")}>{featuresHeading}</h3>}
                <ul className="space-y-2.5">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-3 text-base leading-snug md:text-lg">
                      <Check className="mt-1 h-5 w-5 shrink-0 text-primary" /> <span>{linkify(f.text)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {note && <p className="mt-7 border-l-4 border-primary pl-4 text-lg font-bold leading-snug">{linkify(note)}</p>}
            {ctaLabel && (
              <Button asChild size="lg" className="mt-8">
                <a href={ctaHref}>{ctaLabel}</a>
              </Button>
            )}
          </div>
          {!!pics.length && (
            <div className={cn("grid gap-3 md:gap-4", pics.length > 1 && "grid-cols-2", photoSide === "left" && "lg:order-1")}>
              {pics.map((p, i) => (
                <figure
                  key={i}
                  className={cn(
                    "overflow-hidden rounded-[var(--radius)] shadow-md",
                    dark ? "bg-white/5" : "bg-card",
                    // 3 photos: first one spans the full width; 1 photo: full width
                    (pics.length === 3 && i === 0) || pics.length === 1 ? "col-span-2" : "",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.src}
                    alt={p.alt}
                    loading="lazy"
                    className={cn("w-full object-cover", (pics.length === 3 && i === 0) || pics.length === 1 ? "aspect-[16/10]" : "aspect-[4/3]")}
                  />
                  {p.caption && <figcaption className={cn("px-3 py-2 text-center text-sm font-semibold", dark && "text-white")}>{p.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </div>
      </Section>
    );
  },
};
