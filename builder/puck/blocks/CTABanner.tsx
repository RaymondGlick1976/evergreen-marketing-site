import type { ComponentConfig } from "@puckeditor/core";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSite } from "@/builder/components/SiteContext";

export type CTABannerProps = {
  heading: string;
  text: string;
  buttonLabel: string;
  buttonHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  phone: string;
  style: "walnut" | "forest" | "light";
};

const styles = {
  walnut: "bg-primary text-primary-foreground",
  forest: "bg-accent text-accent-foreground",
  light: "bg-muted text-foreground",
};

export const CTABanner: ComponentConfig<CTABannerProps> = {
  label: "CTA Banner",
  fields: {
    heading: { type: "text", label: "Heading" },
    text: { type: "textarea", label: "Supporting text" },
    buttonLabel: { type: "text", label: "Button label" },
    buttonHref: { type: "text", label: "Button link" },
    secondaryLabel: { type: "text", label: "Secondary button label (blank = hide)" },
    secondaryHref: { type: "text", label: "Secondary button link" },
    phone: { type: "text", label: "Phone number (blank = use Site Settings)" },
    style: {
      type: "select",
      label: "Color",
      options: [
        { label: "Walnut brown", value: "walnut" },
        { label: "Forest green", value: "forest" },
        { label: "Light", value: "light" },
      ],
    },
  },
  defaultProps: {
    heading: "Ready to get started?",
    text: "Get a free, no-pressure estimate and a clear written price.",
    buttonLabel: "Request My Free Quote",
    buttonHref: "#quote",
    secondaryLabel: "",
    secondaryHref: "",
    phone: "",
    style: "walnut",
  },
  render: (props) => <CTABannerView {...props} />,
};

function CTABannerView({ heading, text, buttonLabel, buttonHref, secondaryLabel, secondaryHref, phone: phoneProp, style }: CTABannerProps) {
  const phone = phoneProp || useSite().business.phone;
  return (
    <section className={cn("py-14 md:py-20", styles[style])}>
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 text-center md:px-8">
        <h2 className="max-w-3xl text-3xl font-bold md:text-4xl">{heading}</h2>
        {text && <p className="max-w-2xl text-lg opacity-90">{text}</p>}
        <div className="flex flex-wrap justify-center gap-3">
          {buttonLabel && (
            <Button asChild size="lg" variant={style === "light" ? "default" : "light"}>
              <a href={buttonHref}>{buttonLabel}</a>
            </Button>
          )}
          {secondaryLabel && (
            <Button asChild size="lg" variant={style === "light" ? "outline" : "outlineLight"}>
              <a href={secondaryHref}>{secondaryLabel}</a>
            </Button>
          )}
        </div>
        {phone && (
          <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="inline-flex items-center gap-2 text-lg font-semibold hover:underline">
            <Phone className="h-5 w-5" /> {phone}
          </a>
        )}
      </div>
    </section>
  );
}
