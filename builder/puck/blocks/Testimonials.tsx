import type { ComponentConfig } from "@puckeditor/core";
import { Quote, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { backgroundField, columnsField } from "../fields";
import { Section, SectionHeading, gridCols, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type TestimonialsProps = {
  heading: string;
  intro: string;
  columns: number;
  background: Bg;
  items: { quote: string; name: string; location: string; rating: number }[];
};

export const Testimonials: ComponentConfig<TestimonialsProps> = {
  label: "Testimonials",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    columns: columnsField([1, 2, 3]),
    background: backgroundField,
    items: {
      type: "array",
      label: "Testimonials",
      getItemSummary: (i) => i.name || "Testimonial",
      defaultItemProps: { quote: "Paste a real customer review here.", name: "Customer name", location: "Town, MA", rating: 5 },
      arrayFields: {
        quote: { type: "textarea", label: "Quote" },
        name: { type: "text", label: "Name" },
        location: { type: "text", label: "Town / location" },
        rating: { type: "number", label: "Stars (1-5)", min: 1, max: 5 },
      },
    },
  },
  defaultProps: {
    heading: "What homeowners say",
    intro: "",
    columns: 3,
    background: "cream",
    // Sample copy only. Replace with real customer reviews before publishing.
    items: [
      { quote: "SAMPLE: Replace this with a real review. Describe the result and the experience.", name: "Sample Customer", location: "City, ST", rating: 5 },
      { quote: "SAMPLE: Replace this with a real review. Mention something specific the customer liked.", name: "Sample Customer", location: "City, ST", rating: 5 },
      { quote: "SAMPLE: Replace this with a real review. Fair price, clear communication, beautiful finish.", name: "Sample Customer", location: "City, ST", rating: 5 },
    ],
  },
  render: ({ heading, intro, columns, background, items }) => (
    <Section bg={background} id="testimonials">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <div className={cn("grid gap-6", gridCols[columns] ?? gridCols[3])}>
        {items?.map((t, i) => (
          <Card key={i} className={cn("h-full", isDark(background) && "border-white/10 bg-white/5 text-white")}>
            <CardContent className="flex h-full flex-col gap-4 p-6 pt-6">
              <Quote className="h-8 w-8 text-primary/40" />
              <div className="flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className={cn("h-5 w-5", s < (t.rating ?? 5) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />
                ))}
              </div>
              <blockquote className="flex-1 text-base leading-relaxed">{t.quote}</blockquote>
              <figcaption className="text-sm">
                <span className="font-semibold">{t.name}</span>
                {t.location && <span className={cn(isDark(background) ? "text-white/65" : "text-muted-foreground")}> · {t.location}</span>}
              </figcaption>
            </CardContent>
          </Card>
        ))}
      </div>
    </Section>
  ),
};
