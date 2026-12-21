import type { ComponentConfig } from "@puckeditor/core";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { imageField } from "../fields";

export type HeroProps = {
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  backgroundImage: string;
  overlay: "light" | "medium" | "dark";
  align: "left" | "center";
  badges: { text: string }[];
  checklist?: { title: string; text: string }[];
  sideImage: string;
  sideImageAlt: string;
  floatImage: string;
  floatImageAlt: string;
  graphicsCaption: string;
  layout?: "graphic" | "split";
  frontImage: string;
  frontImageAlt: string;
  tone?: "dark" | "light";
  blend?: "on" | "off";
};

const overlayClass = {
  light: "from-black/40 via-black/30 to-black/40",
  medium: "from-black/60 via-black/50 to-black/60",
  dark: "from-black/80 via-black/70 to-black/80",
};

// Fades the photo's left edge into whatever is behind it (side-by-side screens only)
const fadeLeft =
  "lg:[mask-image:linear-gradient(to_right,transparent_0%,rgb(0_0_0/0.3)_18%,rgb(0_0_0/0.75)_39%,black_60%)]";

export const Hero: ComponentConfig<HeroProps> = {
  label: "Hero",
  fields: {
    eyebrow: { type: "text", label: "Eyebrow (small text above headline)" },
    headline: { type: "textarea", label: "Headline" },
    subheadline: { type: "textarea", label: "Subheadline" },
    checklist: {
      type: "array",
      label: "Checklist under the buttons (none = hide)",
      getItemSummary: (i) => i.title || "Item",
      defaultItemProps: { title: "Feature", text: "What it includes" },
      arrayFields: { title: { type: "text", label: "Title" }, text: { type: "textarea", label: "What it includes" } },
    },
    primaryCtaLabel: { type: "text", label: "Primary button label (blank = hide)" },
    primaryCtaHref: { type: "text", label: "Primary button link" },
    secondaryCtaLabel: { type: "text", label: "Secondary button label (blank = hide)" },
    secondaryCtaHref: { type: "text", label: "Secondary button link" },
    backgroundImage: imageField("Background image"),
    overlay: {
      type: "select",
      label: "Image darkness",
      options: [
        { label: "Light", value: "light" },
        { label: "Medium", value: "medium" },
        { label: "Dark", value: "dark" },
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
    sideImage: imageField("Side graphic (shown beside the text; blank = none)"),
    sideImageAlt: { type: "text", label: "Side graphic description (for screen readers and Google)" },
    floatImage: imageField("Small overlapping graphic (blank = none)"),
    floatImageAlt: { type: "text", label: "Small graphic description" },
    graphicsCaption: { type: "text", label: "Small note under the graphics (blank = hide)" },
    layout: {
      type: "radio",
      label: "Side graphic layout",
      options: [
        { label: "Beside the text", value: "graphic" },
        { label: "Split screen (fills the right half)", value: "split" },
      ],
    },
    frontImage: imageField("Split screen: large graphic on top of the photo, such as a laptop (blank = none)"),
    frontImageAlt: { type: "text", label: "Large graphic description" },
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
      label: "Color style (when there is no background image)",
      options: [
        { label: "Dark", value: "dark" },
        { label: "Light", value: "light" },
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
    overlay: "medium",
    align: "left",
    badges: [{ text: "Free in-home estimate" }, { text: "Locally owned" }, { text: "Written warranty" }],
    checklist: [],
    sideImage: "",
    sideImageAlt: "",
    floatImage: "",
    floatImageAlt: "",
    graphicsCaption: "",
    layout: "graphic",
    frontImage: "",
    frontImageAlt: "",
    tone: "dark",
    blend: "off",
  },
  render: ({ eyebrow, headline, subheadline, primaryCtaLabel, primaryCtaHref, secondaryCtaLabel, secondaryCtaHref, backgroundImage, overlay, align, badges, checklist, sideImage, sideImageAlt, floatImage, floatImageAlt, graphicsCaption, layout, frontImage, frontImageAlt, tone, blend }) => {
    const split = Boolean(sideImage);
    const full = split && layout === "split";
    const light = tone === "light" && !backgroundImage;
    const centered = align === "center" && !split;
    const text = (
      <div className={cn(full ? "max-w-xl" : !split && "max-w-3xl", centered && "mx-auto")}>
        {eyebrow && <p className={cn("mb-4 text-sm font-semibold uppercase tracking-[0.2em]", light ? "text-primary" : "text-amber-200")}>{eyebrow}</p>}
        <h1 className={cn("text-4xl font-bold leading-tight whitespace-pre-line", split ? "md:text-5xl" : "md:text-6xl")}>{headline}</h1>
        {subheadline && <p className={cn("mt-6 text-lg leading-relaxed md:text-xl", light ? "text-foreground/80" : "text-white/85")}>{subheadline}</p>}
        {(primaryCtaLabel || secondaryCtaLabel) && (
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
        )}
        {checklist && checklist.length > 0 && (
          <ul className={cn("mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-2", centered && "mx-auto max-w-2xl text-left")}>
            {checklist.map((c, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", light ? "bg-primary text-primary-foreground" : "bg-amber-300 text-black")}>
                  <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <span className="leading-snug">
                  <strong className="block font-semibold">{c.title}</strong>
                  <span className={cn("mt-1 block text-sm", light ? "text-foreground/75" : "text-white/80")}>{c.text}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {badges?.length > 0 && (
          <ul className={cn("mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm", light ? "text-foreground/85" : "text-white/90", centered && "justify-center")}>
            {badges.map((b, i) => (
              <li key={i} className="flex items-center gap-2">
                <Check className={cn("h-4 w-4", light ? "text-primary" : "text-amber-300")} /> {b.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    );

    return (
      <section
        className={cn("relative isolate overflow-hidden", light ? "border-b border-border text-foreground" : "bg-[var(--dark)] text-white")}
        style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" } : light ? { background: "linear-gradient(135deg, var(--background) 0%, var(--secondary) 100%)" } : undefined}
      >
        {!light && <div className={cn("absolute inset-0 -z-10 bg-gradient-to-b", overlayClass[overlay])} />}
        {full ? (
          <div className="grid lg:grid-cols-2">
            {/* Left padding lines the text up with the header logo on wide screens */}
            <div className="flex items-center px-5 py-14 md:px-8 lg:py-24 lg:pr-10 lg:pl-[max(2rem,calc((100vw-72rem)/2+2rem))]">{text}</div>
            <div className="relative aspect-[4/3] md:aspect-[16/9] lg:aspect-auto lg:min-h-[560px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sideImage} alt={sideImageAlt || ""} width={1596} height={947} fetchPriority="high" className={cn("absolute inset-0 h-full w-full object-cover", blend === "on" && fadeLeft)} />
              {frontImage && (
                <div className="absolute inset-0 flex items-center justify-center p-5 pb-10 lg:p-6 lg:pb-16">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={frontImage} alt={frontImageAlt || ""} width={1012} height={770} fetchPriority="high" className="h-auto max-h-full w-full max-w-[860px] object-contain drop-shadow-2xl" />
                </div>
              )}
              {floatImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={floatImage}
                  alt={floatImageAlt || ""}
                  width={1152}
                  height={864}
                  loading="lazy"
                  className="absolute bottom-4 left-4 hidden h-auto w-[40%] sm:block max-w-[320px] rounded-xl bg-white shadow-2xl ring-1 ring-black/10 lg:bottom-10 lg:left-8"
                />
              )}
              {graphicsCaption && <p className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs text-foreground/80">{graphicsCaption}</p>}
            </div>
          </div>
        ) : (
        <div
          className={cn(
            "mx-auto max-w-6xl px-5 md:px-8",
            split ? "grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr] lg:gap-10" : "py-24 md:py-36",
            centered && "text-center",
          )}
        >
          {text}
          {split && (
            <div className="mx-auto w-full max-w-xl lg:max-w-none">
              <div className={cn("relative", floatImage && "pb-14 pl-6 sm:pb-16 sm:pl-10")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sideImage}
                  alt={sideImageAlt || ""}
                  width={1152}
                  height={864}
                  fetchPriority="high"
                  className="h-auto w-full drop-shadow-2xl"
                />
                {floatImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={floatImage}
                    alt={floatImageAlt || ""}
                    loading="lazy"
                    className="absolute bottom-0 left-0 h-auto w-[46%] rounded-xl bg-white shadow-2xl ring-1 ring-black/10"
                  />
                )}
              </div>
              {graphicsCaption && <p className="mt-3 text-center text-xs text-white/60">{graphicsCaption}</p>}
            </div>
          )}
        </div>
        )}
      </section>
    );
  },
};
