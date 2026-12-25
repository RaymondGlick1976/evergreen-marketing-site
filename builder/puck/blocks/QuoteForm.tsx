import type { ComponentConfig } from "@puckeditor/core";
import { Check, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { backgroundField } from "../fields";
import { Section, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";
import { useSite } from "@/builder/components/SiteContext";
import { CrmForm } from "@/builder/components/CrmForm";

export type QuoteFormProps = {
  heading: string;
  intro: string;
  background: Bg;
  formName: string;
  successUrl: string;
  submitLabel: string;
  serviceOptions: { label: string }[];
  askTimeline: "yes" | "no";
  privacyNote: string;
  sidePoints: { text: string }[];
  phone: string;
  email: string;
  crmUrl: string;
  crmFormId: string;
};

const timelines = ["As soon as possible", "Within 1-3 months", "3-6 months", "Just researching"];

export const QuoteForm: ComponentConfig<QuoteFormProps> = {
  label: "Quote Form",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    background: backgroundField,
    formName: { type: "text", label: "Netlify form name (no spaces)" },
    successUrl: { type: "text", label: "Thank-you page URL" },
    submitLabel: { type: "text", label: "Submit button label" },
    serviceOptions: {
      type: "array",
      label: "Service dropdown options (none = use Site Settings services)",
      getItemSummary: (i) => i.label || "Option",
      defaultItemProps: { label: "Other" },
      arrayFields: { label: { type: "text", label: "Option" } },
    },
    askTimeline: {
      type: "radio",
      label: "Ask about timeline",
      options: [
        { label: "Yes", value: "yes" },
        { label: "No", value: "no" },
      ],
    },
    privacyNote: { type: "text", label: "Small print under button" },
    sidePoints: {
      type: "array",
      label: "Reassurance points (beside form)",
      getItemSummary: (i) => i.text || "Point",
      defaultItemProps: { text: "Free estimate" },
      arrayFields: { text: { type: "text", label: "Text" } },
    },
    phone: { type: "text", label: "Phone (blank = use Site Settings)" },
    email: { type: "text", label: "Email (blank = use Site Settings)" },
    crmUrl: { type: "text", label: "CRM address (blank = Netlify form only)" },
    crmFormId: { type: "text", label: "CRM booking form ID (blank = Netlify form only)" },
  },
  defaultProps: {
    heading: "Get your free quote",
    intro: "Tell us a little about your project. We usually reply within one business day.",
    background: "cream",
    formName: "quote-request",
    successUrl: "/thank-you/",
    submitLabel: "Send My Quote Request",
    serviceOptions: [],
    askTimeline: "yes",
    privacyNote: "We will only use your details to respond to your request.",
    sidePoints: [{ text: "Free, no-pressure estimate" }, { text: "Written price before any work starts" }],
    phone: "",
    email: "",
    crmUrl: "",
    crmFormId: "",
  },
  render: (props) => <QuoteFormView {...props} />,
};

function QuoteFormView({ heading, intro, background, formName, successUrl, submitLabel, serviceOptions, askTimeline, privacyNote, sidePoints, phone: phoneProp, email: emailProp, crmUrl, crmFormId, puck }: QuoteFormProps & { puck?: { isEditing?: boolean } }) {
    const site = useSite();
    const phone = phoneProp || site.business.phone;
    const email = emailProp || site.business.email;
    const options = serviceOptions?.length ? serviceOptions.map((o) => o.label) : [...site.services.map((x) => x.title), "Not sure yet"];
    const dark = isDark(background);
    return (
      <Section bg={background} id="quote">
        <div className="grid gap-10 lg:grid-cols-5 lg:gap-14">
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold md:text-4xl">{heading}</h2>
            {intro && <p className={cn("mt-4 text-lg leading-relaxed", dark ? "text-white/80" : "text-muted-foreground")}>{intro}</p>}
            {sidePoints?.length > 0 && (
              <ul className="mt-6 space-y-3">
                {sidePoints.map((p, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" /> <span>{p.text}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 space-y-2 font-semibold">
              {phone && (
                <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="flex items-center gap-2 hover:underline">
                  <Phone className="h-5 w-5 text-primary" /> {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-2 hover:underline">
                  <Mail className="h-5 w-5 text-primary" /> {email}
                </a>
              )}
            </div>
          </div>
          <CrmForm
            formName={formName}
            successUrl={successUrl}
            crmUrl={crmUrl}
            crmFormId={crmFormId}
            editing={puck?.isEditing}
            className="rounded-2xl border bg-card p-6 text-card-foreground shadow-md md:p-8 lg:col-span-3"
          >
            <input type="hidden" name="form-name" value={formName} />
            <p className="hidden">
              <label>
                Do not fill this out: <input name="bot-field" />
              </label>
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={`${formName}-name`}>Your name</Label>
                <Input id={`${formName}-name`} name="name" required autoComplete="name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${formName}-phone`}>Phone</Label>
                <Input id={`${formName}-phone`} name="phone" type="tel" required autoComplete="tel" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${formName}-email`}>Email</Label>
                <Input id={`${formName}-email`} name="email" type="email" required autoComplete="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${formName}-town`}>Town</Label>
                <Input id={`${formName}-town`} name="town" autoComplete="address-level2" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${formName}-service`}>What do you need?</Label>
                <NativeSelect id={`${formName}-service`} name="service" defaultValue="">
                  <option value="" disabled>
                    Choose one
                  </option>
                  {options.map((o, i) => (
                    <option key={i} value={o}>
                      {o}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              {askTimeline === "yes" && (
                <div className="space-y-2">
                  <Label htmlFor={`${formName}-timeline`}>When are you hoping to start?</Label>
                  <NativeSelect id={`${formName}-timeline`} name="timeline" defaultValue="">
                    <option value="" disabled>
                      Choose one
                    </option>
                    {timelines.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor={`${formName}-message`}>Tell us about your project</Label>
                <Textarea id={`${formName}-message`} name="message" placeholder="Size, style, where it will go, anything else we should know..." />
              </div>
            </div>
            <Button type="submit" size="lg" className="mt-6 w-full sm:w-auto">
              {submitLabel}
            </Button>
            {privacyNote && <p className="mt-3 text-xs text-muted-foreground">{privacyNote}</p>}
          </CrmForm>
        </div>
      </Section>
    );
}
