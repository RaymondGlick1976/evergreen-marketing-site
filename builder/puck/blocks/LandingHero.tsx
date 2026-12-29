import type { ComponentConfig } from "@puckeditor/core";
import { Check, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSite } from "@/builder/components/SiteContext";
import { LeadForm } from "@/builder/components/LeadForm";
import { LandingBar } from "@/builder/components/LandingBar";
import { imageField } from "../fields";

export type LandingHeroProps = {
  layout: "photo" | "dark";
  eyebrow: string;
  headline: string;
  subheadline: string;
  bullets: { text: string }[];
  image: string;
  imageAlt: string;
  proof: string;
  formHeading: string;
  formIntro: string;
  needLabel: string;
  needOptions: { label: string }[];
  sizeLabel: string;
  townLabel: string;
  askTimeline: "yes" | "no";
  messageLabel: string;
  submitLabel: string;
  privacyNote: string;
  successUrl: string;
  crmUrl: string;
  crmFormId: string;
};

/** Top of an ad landing page: the offer and the form side by side. A page that starts with this block gets no menu. */
export const LandingHero: ComponentConfig<LandingHeroProps> = {
  label: "Ad landing page top (with form)",
  fields: {
    layout: {
      type: "radio",
      label: "Look",
      options: [
        { label: "Light, photo beside the form", value: "photo" },
        { label: "Dark, photo behind everything", value: "dark" },
      ],
    },
    eyebrow: { type: "text", label: "Small text above headline" },
    headline: { type: "textarea", label: "Headline (match it to the ad)" },
    subheadline: { type: "textarea", label: "Subheadline" },
    bullets: {
      type: "array",
      label: "Reasons to ask for a quote (3 or 4)",
      getItemSummary: (i) => i.text || "Reason",
      defaultItemProps: { text: "Free quote" },
      arrayFields: { text: { type: "text", label: "Text" } },
    },
    image: imageField("Photo"),
    imageAlt: { type: "text", label: "Photo description (alt text)" },
    proof: { type: "text", label: "Review line, shown with 5 stars (blank = hide)" },
    formHeading: { type: "text", label: "Form heading" },
    formIntro: { type: "text", label: "Form intro" },
    needLabel: { type: "text", label: "First question" },
    needOptions: {
      type: "array",
      label: "First question's choices",
      getItemSummary: (i) => i.label || "Choice",
      defaultItemProps: { label: "Not sure yet" },
      arrayFields: { label: { type: "text", label: "Choice" } },
    },
    sizeLabel: { type: "text", label: "Size question (blank = don't ask)" },
    townLabel: { type: "text", label: "Town question" },
    askTimeline: {
      type: "radio",
      label: "Ask when they need it",
      options: [
        { label: "Yes", value: "yes" },
        { label: "No", value: "no" },
      ],
    },
    messageLabel: { type: "text", label: "Message question (blank = don't ask)" },
    submitLabel: { type: "text", label: "Button label" },
    privacyNote: { type: "text", label: "Small print under button" },
    successUrl: { type: "text", label: "Thank-you page URL" },
    crmUrl: { type: "text", label: "CRM address" },
    crmFormId: { type: "text", label: "CRM booking form ID (decides which ad the lead counts for)" },
  },
  defaultProps: {
    layout: "photo",
    eyebrow: "",
    headline: "Say what the ad promised",
    subheadline: "One sentence on what you make, where, and what happens next.",
    bullets: [{ text: "First reason" }, { text: "Second reason" }, { text: "Third reason" }],
    image: "",
    imageAlt: "",
    proof: "",
    formHeading: "Get your free quote",
    formIntro: "",
    needLabel: "What do you need?",
    needOptions: [{ label: "Not sure yet" }],
    sizeLabel: "",
    townLabel: "What town are you in?",
    askTimeline: "no",
    messageLabel: "",
    submitLabel: "Get My Free Quote",
    privacyNote: "We only use your details to answer your request.",
    successUrl: "/thank-you/",
    crmUrl: "",
    crmFormId: "",
  },
  render: (props) => <LandingHeroView {...props} />,
};

function LandingHeroView(p: LandingHeroProps & { puck?: { isEditing?: boolean } }) {
  const { business } = useSite();
  const dark = p.layout === "dark";
  const proof = p.proof && (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold", dark ? "text-white" : "text-foreground")}>
      <span className="flex" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="h-5 w-5 fill-amber-400 text-amber-400" />
        ))}
      </span>
      {p.proof}
    </p>
  );
  return (
    <section
      className={cn("relative isolate overflow-hidden", dark ? "bg-[var(--dark)] text-white" : "border-b border-border text-foreground")}
      style={dark ? undefined : { background: "linear-gradient(135deg, var(--background) 0%, var(--secondary) 100%)" }}
    >
      {dark && p.image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/60 to-black/25" />
        </>
      )}
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 md:px-8 md:py-14 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          {p.eyebrow && <p className={cn("mb-3 text-sm font-bold uppercase tracking-[0.14em]", dark ? "text-[color-mix(in_srgb,var(--primary)_60%,white)]" : "text-[color-mix(in_srgb,var(--primary)_65%,black)]")}>{p.eyebrow}</p>}
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{p.headline}</h1>
          {p.subheadline && <p className={cn("mt-4 text-lg leading-relaxed", dark ? "text-white/90" : "text-foreground/80")}>{p.subheadline}</p>}
          <ul className={cn("mt-5 grid gap-x-6 gap-y-2.5 font-semibold", !dark && "sm:grid-cols-2")}>
            {p.bullets?.map((b, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {b.text}
              </li>
            ))}
          </ul>
          {proof && <div className="mt-6">{proof}</div>}
          {!dark && p.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt={p.imageAlt} width={960} height={540} fetchPriority="high" className="mt-6 aspect-[16/9] w-full rounded-[var(--radius)] object-cover shadow-lg" />
          )}
        </div>
        <div id="quote" className="scroll-mt-4 self-start rounded-2xl border border-border border-t-8 border-t-primary bg-card p-5 text-card-foreground shadow-2xl sm:p-7">
          <h2 className="text-2xl font-bold">{p.formHeading}</h2>
          {p.formIntro && <p className="mt-1 text-muted-foreground">{p.formIntro}</p>}
          <div className="mt-5">
            <LeadForm {...p} phone={business.phone} editing={p.puck?.isEditing} />
          </div>
        </div>
      </div>
      {!p.puck?.isEditing && <LandingBar phone={business.phone} label={p.submitLabel} />}
    </section>
  );
}
