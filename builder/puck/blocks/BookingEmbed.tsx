import type { ComponentConfig } from "@puckeditor/core";
import { backgroundField } from "../fields";
import { Section, SectionHeading, type Bg } from "../section";

export type BookingEmbedProps = {
  heading: string;
  intro: string;
  embedUrl: string;
  height: number;
  background: Bg;
};

export const BookingEmbed: ComponentConfig<BookingEmbedProps> = {
  label: "Booking form (embed)",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    embedUrl: { type: "text", label: "Booking page URL (https://...)" },
    height: { type: "number", label: "Height in pixels", min: 300, max: 2000 },
    background: backgroundField,
  },
  defaultProps: {
    heading: "Book online",
    intro: "",
    embedUrl: "",
    height: 800,
    background: "white",
  },
  render: ({ heading, intro, embedUrl, height, background }) => (
    <Section bg={background} id="book">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      {embedUrl ? (
        <iframe
          src={embedUrl}
          title={heading || "Booking form"}
          width="100%"
          height={height || 800}
          loading="lazy"
          className="w-full rounded-lg border-0 bg-white"
        />
      ) : (
        <p className="text-center text-muted-foreground">Add the booking page URL in the editor.</p>
      )}
    </Section>
  ),
};
