import type { ComponentConfig } from "@puckeditor/core";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { backgroundField } from "../fields";
import { Section, SectionHeading, linkify, stripLinks, type Bg } from "../section";

export type FAQProps = {
  heading: string;
  intro: string;
  background: Bg;
  addSchema: "yes" | "no";
  items: { question: string; answer: string }[];
};

export const FAQ: ComponentConfig<FAQProps> = {
  label: "FAQ",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    background: backgroundField,
    addSchema: {
      type: "radio",
      label: "Add FAQ structured data (SEO)",
      options: [
        { label: "Yes", value: "yes" },
        { label: "No", value: "no" },
      ],
    },
    items: {
      type: "array",
      label: "Questions",
      getItemSummary: (i) => i.question || "Question",
      defaultItemProps: { question: "New question?", answer: "Answer goes here." },
      arrayFields: {
        question: { type: "text", label: "Question" },
        answer: { type: "textarea", label: "Answer" },
      },
    },
  },
  defaultProps: {
    heading: "Frequently asked questions",
    intro: "",
    background: "white",
    addSchema: "yes",
    items: [
      { question: "What services do you offer?", answer: "Replace this with a short, clear answer. Real questions your customers ask make the best FAQs." },
      { question: "How much does it cost?", answer: "Explain how you price your work and how customers can get an estimate." },
      { question: "How long does a project take?", answer: "Give a typical timeline and what affects it." },
      { question: "What areas do you serve?", answer: "List the towns or region you serve." },
    ],
  },
  render: ({ heading, intro, background, addSchema, items }) => {
    const ld = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: (items ?? []).map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: stripLinks(i.answer) } })),
    };
    return (
      <Section bg={background} id="faq">
        <SectionHeading heading={heading} intro={intro} bg={background} />
        <div className="mx-auto max-w-3xl">
          <Accordion type="single" collapsible>
            {items?.map((item, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>{linkify(item.answer)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        {addSchema === "yes" && items?.length > 0 && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
        )}
      </Section>
    );
  },
};
