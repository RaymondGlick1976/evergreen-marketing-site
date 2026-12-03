import type { ComponentConfig } from "@puckeditor/core";
import { backgroundField } from "../fields";
import { Section, SectionHeading, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type ProcessStepsProps = {
  heading: string;
  intro: string;
  layout: "horizontal" | "vertical";
  background: Bg;
  steps: { title: string; description: string; duration: string }[];
};

export const ProcessSteps: ComponentConfig<ProcessStepsProps> = {
  label: "Process Steps",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    layout: {
      type: "radio",
      label: "Layout",
      options: [
        { label: "Horizontal", value: "horizontal" },
        { label: "Vertical", value: "vertical" },
      ],
    },
    background: backgroundField,
    steps: {
      type: "array",
      label: "Steps",
      getItemSummary: (i) => i.title || "Step",
      defaultItemProps: { title: "New step", description: "Describe this step.", duration: "" },
      arrayFields: {
        title: { type: "text", label: "Title" },
        description: { type: "textarea", label: "Description" },
        duration: { type: "text", label: "Timing (optional, e.g. Day 1)" },
      },
    },
  },
  defaultProps: {
    heading: "How it works",
    intro: "A simple, predictable process from first call to final walkthrough.",
    layout: "horizontal",
    background: "white",
    steps: [
      { title: "Free estimate", description: "We talk through what you need, look at the project and answer your questions.", duration: "Day 1" },
      { title: "Get a clear plan", description: "You get a written estimate and timeline before any work begins.", duration: "Week 1" },
      { title: "We do the work", description: "Our crew gets started on the agreed date and keeps you updated.", duration: "Week 2" },
      { title: "Final walkthrough", description: "We review the finished work together to make sure you are happy.", duration: "Week 3" },
    ],
  },
  render: ({ heading, intro, layout, background, steps }) => (
    <Section bg={background} id="process">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <ol className={cn("grid gap-8", layout === "horizontal" ? "md:grid-cols-2 lg:grid-cols-4" : "mx-auto max-w-3xl")}>
        {steps?.map((s, i) => (
          <li key={i} className={cn("relative flex gap-5", layout === "horizontal" && "flex-col")}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground shadow">{i + 1}</div>
            <div>
              {s.duration && <p className="mb-1 text-xs font-bold uppercase tracking-wider text-accent">{s.duration}</p>}
              <h3 className="text-xl font-semibold">{s.title}</h3>
              <p className={cn("mt-2 leading-relaxed", isDark(background) ? "text-white/75" : "text-muted-foreground")}>{s.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  ),
};
