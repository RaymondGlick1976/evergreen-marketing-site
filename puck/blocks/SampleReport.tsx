import type { ComponentConfig } from "@puckeditor/core";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { backgroundField, imageField } from "../fields";
import { Section, SectionHeading, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type SampleReportProps = {
  heading: string;
  intro: string;
  background: Bg;
  pages: { image: string; alt: string; caption: string }[];
  buttonLabel: string;
  buttonHref: string;
  note: string;
};

export const SampleReport: ComponentConfig<SampleReportProps> = {
  label: "Sample report (pages and a PDF link)",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    background: backgroundField,
    pages: {
      type: "array",
      label: "Page pictures (tall, letter shape)",
      getItemSummary: (i) => i.caption || "Page",
      defaultItemProps: { image: "", alt: "", caption: "" },
      arrayFields: { image: imageField("Picture"), alt: { type: "text", label: "Picture description" }, caption: { type: "text", label: "Caption" } },
    },
    buttonLabel: { type: "text", label: "Button label" },
    buttonHref: { type: "text", label: "PDF address" },
    note: { type: "text", label: "Small note (blank = hide)" },
  },
  defaultProps: { heading: "See a sample", intro: "", background: "cream", pages: [], buttonLabel: "Open the full sample (PDF)", buttonHref: "", note: "" },
  render: ({ heading, intro, background, pages, buttonLabel, buttonHref, note }) => (
    <Section bg={background} id="sample">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <div className="mx-auto grid max-w-4xl gap-8 sm:grid-cols-2">
        {pages?.map((p, i) => (
          <figure key={i}>
            <a href={buttonHref} target="_blank" rel="noopener" className="block overflow-hidden rounded-md border border-border bg-white shadow-lg transition-shadow hover:shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.alt} width={935} height={1210} loading="lazy" className="h-auto w-full" />
            </a>
            {p.caption && <figcaption className="mt-3 text-center font-semibold">{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
      {buttonHref && (
        <div className="mt-10 text-center">
          <Button asChild size="lg" variant={isDark(background) ? "outlineLight" : "outline"}>
            <a href={buttonHref} target="_blank" rel="noopener">
              <FileText className="h-5 w-5" aria-hidden /> {buttonLabel}
            </a>
          </Button>
          {note && <p className={cn("mt-4 text-sm", isDark(background) ? "text-white/75" : "text-muted-foreground")}>{note}</p>}
        </div>
      )}
    </Section>
  ),
};
