import type { ComponentConfig } from "@puckeditor/core";
import { CircleCheck } from "lucide-react";
import { useSite } from "@/components/SiteContext";
import { AuditForm } from "@/components/AuditForm";

export type AuditHeroProps = {
  headline: string;
  subheadline: string;
  bullets: { text: string }[];
  formHeading: string;
  submitLabel: string;
  consentLabel: string;
  privacyNote: string;
  successUrl: string;
};

/** Top of the free audit ad page: the offer and the form. A page that starts with this block gets the ad's colors and no menu. */
export const AuditHero: ComponentConfig<AuditHeroProps> = {
  label: "Free audit top (with form)",
  fields: {
    headline: { type: "textarea", label: "Headline (match it to the ad)" },
    subheadline: { type: "textarea", label: "Subheadline" },
    bullets: {
      type: "array",
      label: "Points beside the form",
      getItemSummary: (i) => i.text || "Point",
      defaultItemProps: { text: "New point" },
      arrayFields: { text: { type: "text", label: "Text" } },
    },
    formHeading: { type: "text", label: "Form heading" },
    submitLabel: { type: "text", label: "Button label" },
    consentLabel: { type: "textarea", label: "Marketing box wording (blank = no box)" },
    privacyNote: { type: "text", label: "Small print under button" },
    successUrl: { type: "text", label: "Thank-you page URL" },
  },
  defaultProps: {
    headline: "Get More Customers From Google",
    subheadline: "See what is holding your business back, free.",
    bullets: [{ text: "Free audit" }],
    formHeading: "Get your free audit",
    submitLabel: "Get my free audit",
    consentLabel: "Also send me tips and offers. Unsubscribe anytime.",
    privacyNote: "One free audit per business.",
    successUrl: "/free-audit-thank-you/",
  },
  render: (props) => <AuditHeroView {...props} />,
};

function AuditHeroView(p: AuditHeroProps & { puck?: { isEditing?: boolean } }) {
  const { business } = useSite();
  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-[linear-gradient(135deg,#ffffff_0%,#f3f8f6_55%,#d3eadd_100%)]">
      <svg aria-hidden viewBox="0 0 300 300" className="absolute right-0 top-0 -z-10 hidden h-56 w-56 md:block">
        <polygon points="90,0 300,0 195,105" fill="#1c9959" />
        <polygon points="300,0 300,210 195,105" fill="#16325c" />
      </svg>
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 md:px-8 md:py-14 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="lg:pt-6">
          <h1 className="text-4xl font-bold leading-[1.08] text-primary sm:text-5xl lg:text-6xl">{p.headline}</h1>
          {p.subheadline && <p className="mt-4 text-xl font-semibold leading-snug text-[var(--navy)] sm:text-2xl">{p.subheadline}</p>}
          <ul className="mt-6 space-y-3 text-lg">
            {p.bullets?.map((b, i) => (
              <li key={i} className="flex items-start gap-3">
                <CircleCheck className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden /> {b.text}
              </li>
            ))}
          </ul>
        </div>
        <div id="audit-form" className="scroll-mt-4 self-start rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-7">
          <h2 className="mb-5 text-2xl font-bold text-[var(--navy)]">{p.formHeading}</h2>
          <AuditForm submitLabel={p.submitLabel} successUrl={p.successUrl} consentLabel={p.consentLabel} privacyNote={p.privacyNote} email={business.email} editing={p.puck?.isEditing} />
        </div>
      </div>
    </section>
  );
}
