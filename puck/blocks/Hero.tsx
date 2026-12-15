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
  sideImage: string;
  sideImageAlt: string;
  floatImage: string;
  floatImageAlt: string;
  graphicsCaption: string;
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
    sideImage: "",
    sideImageAlt: "",
    floatImage: "",
    floatImageAlt: "",
    graphicsCaption: "",
  },
  render: ({ eyebrow, headline, subheadline, primaryCtaLabel, primaryCtaHref, secondaryCtaLabel, secondaryCtaHref, backgroundImage, overlay, align, badges, sideImage, sideImageAlt, floatImage, floatImageAlt, graphicsCaption }) => {
    const split = Boolean(sideImage);
    const centered = align === "center" && !split;
    return (
      <section
        className="relative isolate overflow-hidden bg-[var(--dark)] text-white"
        style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        <div className={cn("absolute inset-0 -z-10 bg-gradient-to-b", overlayClass[overlay])} />
        <div
          className={cn(
            "mx-auto max-w-6xl px-5 md:px-8",
            split ? "grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr] lg:gap-10" : "py-24 md:py-36",
            centered && "text-center",
          )}
        >
          <div className={cn(!split && "max-w-3xl", centered && "mx-auto")}>
            {eyebrow && <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">{eyebrow}</p>}
            <h1 className={cn("text-4xl font-bold leading-tight whitespace-pre-line", split ? "md:text-5xl" : "md:text-6xl")}>{headline}</h1>
            {subheadline && <p className="mt-6 text-lg leading-relaxed text-white/85 md:text-xl">{subheadline}</p>}
            <div className={cn("mt-8 flex flex-wrap gap-3", centered && "justify-center")}>
              {primaryCtaLabel && (
                <Button asChild size="lg">
                  <a href={primaryCtaHref}>{primaryCtaLabel}</a>
                </Button>
              )}
              {secondaryCtaLabel && (
                <Button asChild size="lg" variant="outlineLight">
                  <a href={secondaryCtaHref}>{secondaryCtaLabel}</a>
                </Button>
              )}
            </div>
            {badges?.length > 0 && (
              <ul className={cn("mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90", centered && "justify-center")}>
                {badges.map((b, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-amber-300" /> {b.text}
                  </li>
                ))}
              </ul>
            )}
          </div>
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
      </section>
    );
  },
};
