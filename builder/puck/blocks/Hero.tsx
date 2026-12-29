import type { ComponentConfig } from "@puckeditor/core";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { imageField } from "../fields";
import { HeroSlideshow } from "@/builder/components/HeroSlideshow";

export type HeroProps = {
  /** The style picker. Nothing is saved here. */
  style?: undefined;
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  backgroundImage: string;
  sideImage: string;
  sideImageAlt: string;
  slides: { src: string; alt: string }[];
  overlay: "light" | "medium" | "dark";
  tone: "dark" | "light";
  layout: "framed" | "split" | "text";
  blend?: "on" | "off";
  align: "left" | "center";
  badges: { text: string }[];
};

const overlayClass = {
  light: "from-black/40 via-black/30 to-black/40",
  medium: "from-black/60 via-black/50 to-black/60",
  dark: "from-black/80 via-black/70 to-black/80",
};

export const Hero: ComponentConfig<HeroProps> = {
  label: "Hero",
  fields: {
    eyebrow: { type: "text", label: "Eyebrow (small text above headline)" },
    headline: { type: "textarea", label: "Headline" },
    subheadline: { type: "textarea", label: "Subheadline" },
    primaryCtaLabel: { type: "text", label: "Primary button label" },
    primaryCtaHref: { type: "text", label: "Primary button link" },
    secondaryCtaLabel: { type: "text", label: "Secondary button label (blank = hide)" },
    secondaryCtaHref: { type: "text", label: "Secondary button link" },
    backgroundImage: imageField("Background image (blank = gradient / dark color from Site Settings)"),
    sideImage: imageField("Photo on the right (blank = hide)"),
    sideImageAlt: { type: "text", label: "Photo description (alt text)" },
    slides: {
      type: "array",
      label: "More photos for a slideshow (none = single photo)",
      getItemSummary: (i) => i.alt || i.src || "Photo",
      defaultItemProps: { src: "", alt: "" },
      arrayFields: { src: imageField("Photo"), alt: { type: "text", label: "Photo description (alt text)" } },
    },
    overlay: {
      type: "select",
      label: "Image darkness",
      options: [
        { label: "Light", value: "light" },
        { label: "Medium", value: "medium" },
        { label: "Dark", value: "dark" },
      ],
    },
    layout: {
      type: "radio",
      label: "Layout",
      options: [
        { label: "Framed photo", value: "framed" },
        { label: "Split screen", value: "split" },
        { label: "Big title, no photo", value: "text" },
      ],
    },
    blend: {
      type: "radio",
      label: "Split screen: fade the photo into the text side",
      options: [
        { label: "Fade", value: "on" },
        { label: "Sharp edge", value: "off" },
      ],
    },
    tone: {
      type: "radio",
      label: "Color style",
      options: [
        { label: "Dark", value: "dark" },
        { label: "Light", value: "light" },
      ],
    },
    align: {
      type: "radio",
      label: "Text alignment",
      options: [
        { label: "Left", value: "left" },
        { label: "Center", value: "center" },
      ],
    },
    badges: {
      type: "array",
      label: "Trust badges",
      getItemSummary: (i) => i.text || "Badge",
      defaultItemProps: { text: "Free in-home estimate" },
      arrayFields: { text: { type: "text", label: "Text" } },
    },
  },
  defaultProps: {
    eyebrow: "Your trusted local pro",
    headline: "Quality work you can count on",
    subheadline:
      "A short sentence about what you do, who you do it for, and where. Edit this text in the editor.",
    primaryCtaLabel: "Get a Free Quote",
    primaryCtaHref: "#quote",
    secondaryCtaLabel: "See Our Work",
    secondaryCtaHref: "#gallery",
    backgroundImage: "/images/hero.svg",
    sideImage: "",
    sideImageAlt: "",
    slides: [],
    overlay: "medium",
    tone: "dark",
    layout: "framed",
    blend: "off",
    align: "left",
    badges: [{ text: "Free in-home estimate" }, { text: "Locally owned" }, { text: "Written warranty" }],
  },
  render: ({ eyebrow, headline, subheadline, primaryCtaLabel, primaryCtaHref, secondaryCtaLabel, secondaryCtaHref, backgroundImage, sideImage, sideImageAlt, slides, overlay, tone, layout, blend, align, badges }) => {
    const light = tone === "light" && !backgroundImage;
    const mode = layout === "text" || !sideImage ? "text" : layout === "split" ? "split" : "framed";
    const big = layout === "text";
    // Color at the middle of the light panel's 135deg gradient (or the dark background)
    const fadeColor = light ? "color-mix(in srgb, var(--background) 50%, var(--secondary))" : backgroundImage ? "rgb(0 0 0 / 0.55)" : "var(--dark)";
    const centered = mode === "text" && (align === "center" || big);
    const eyebrowColor = light ? "text-[color-mix(in_srgb,var(--primary)_70%,black)]" : "text-[color-mix(in_srgb,var(--primary)_65%,white)]";

    const text = (
      <div className={cn(mode === "framed" ? "max-w-2xl" : mode === "split" ? "max-w-xl" : big ? "max-w-4xl" : "max-w-3xl", centered && "mx-auto")}>
        {eyebrow && <p className={cn("mb-4 text-sm font-semibold uppercase tracking-[0.2em]", eyebrowColor)}>{eyebrow}</p>}
        <h1 className={cn("font-bold leading-tight whitespace-pre-line", big ? "text-5xl md:text-7xl md:leading-[1.05]" : "text-4xl md:text-6xl")}>{headline}</h1>
        {subheadline && <p className={cn("mt-6 text-lg leading-relaxed md:text-xl", big && "mx-auto max-w-3xl", light ? "text-foreground/80" : "text-white/85")}>{subheadline}</p>}
        <div className={cn("mt-8 flex flex-wrap gap-3", centered && "justify-center")}>
          {primaryCtaLabel && (
            <Button asChild size="lg">
              <a href={primaryCtaHref}>{primaryCtaLabel}</a>
            </Button>
          )}
          {secondaryCtaLabel && (
            <Button asChild size="lg" variant={light ? "outline" : "outlineLight"}>
              <a href={secondaryCtaHref}>{secondaryCtaLabel}</a>
            </Button>
          )}
        </div>
        {badges?.length > 0 &&
          (big ? (
            <ul className="mt-10 flex flex-wrap justify-center gap-3">
              {badges.map((b, i) => (
                <li key={i} className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold md:text-base", light ? "border-border bg-white/80 text-foreground" : "border-white/25 bg-white/10 text-white")}>
                  <Check className={cn("h-4 w-4", light ? "text-primary" : eyebrowColor)} /> {b.text}
                </li>
              ))}
            </ul>
          ) : (
            <ul className={cn("mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm", light ? "text-foreground/85" : "text-white/90", centered && "justify-center")}>
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Check className={cn("h-4 w-4", light ? "text-primary" : eyebrowColor)} /> {b.text}
                </li>
              ))}
            </ul>
          ))}
      </div>
    );

    return (
      <section
        className={cn("relative isolate overflow-hidden", light ? "border-b border-border text-foreground" : "bg-[var(--dark)] text-white")}
        style={
          backgroundImage
            ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }
            : light
              ? { background: "linear-gradient(135deg, var(--background) 0%, var(--secondary) 100%)" }
              : { background: "var(--dark-bg)" }
        }
      >
        {backgroundImage && <div className={cn("absolute inset-0 -z-10 bg-gradient-to-b", overlayClass[overlay])} />}

        {mode === "split" && (
          <div className="grid md:grid-cols-2">
            {/* Left padding lines the text up with the header logo on wide screens */}
            <div className="flex items-center px-5 py-14 md:py-24 md:pr-12 md:pl-[max(2rem,calc((100vw-72rem)/2+2rem))]">{text}</div>
            <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[520px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sideImage} alt={sideImageAlt} width={960} height={720} className="absolute inset-0 h-full w-full object-cover" />
              {blend === "on" && (
                // Fades the photo's left edge into the text panel's color (side-by-side screens only)
                <div
                  aria-hidden
                  className="absolute inset-y-0 left-0 hidden w-3/5 md:block"
                  style={{
                    background: `linear-gradient(to right, ${fadeColor} 0%, color-mix(in srgb, ${fadeColor} 70%, transparent) 30%, color-mix(in srgb, ${fadeColor} 25%, transparent) 65%, transparent 100%)`,
                  }}
                />
              )}
            </div>
          </div>
        )}

        {mode === "text" && <div className={cn("mx-auto max-w-6xl px-5 md:px-8", big ? "py-20 md:py-28" : "py-20 md:py-32", centered && "text-center")}>{text}</div>}

        {mode === "framed" && (
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-[1.35fr_1fr] md:gap-14 md:px-8 md:py-32">
            {text}
            <div className="mx-auto w-full max-w-sm p-4 md:max-w-none">
              <div className="relative">
                {/* Tilted accent frame behind the straight photo */}
                <div aria-hidden className="absolute -inset-4 rotate-[3deg] rounded-[var(--radius)] bg-[var(--accent)] shadow-2xl shadow-black/60" />
                {slides?.filter((x) => x.src).length ? (
                  <HeroSlideshow slides={[{ src: sideImage, alt: sideImageAlt }, ...slides.filter((x) => x.src)]} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sideImage}
                    alt={sideImageAlt}
                    width={800}
                    height={600}
                    className="relative aspect-[4/3] w-full rounded-[var(--radius)] object-cover shadow-xl shadow-black/40"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  },
};
