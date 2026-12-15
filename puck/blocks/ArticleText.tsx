import type { ComponentConfig } from "@puckeditor/core";
import type { ReactNode } from "react";
import { backgroundField, imageField } from "../fields";
import { cn } from "@/lib/utils";
import { Section, isDark, type Bg } from "../section";

export type ArticleTextProps = { content: ReactNode; background: Bg; image: string; imageAlt: string; imageCaption: string };

export const ArticleText: ComponentConfig<ArticleTextProps> = {
  label: "Article text",
  fields: {
    content: { type: "richtext", label: "Text (headings, lists, links, bold)" },
    background: backgroundField,
    image: imageField("Graphic above the text (blank = none)"),
    imageAlt: { type: "text", label: "Graphic description (for screen readers and Google)" },
    imageCaption: { type: "text", label: "Small note under the graphic (blank = hide)" },
  },
  defaultProps: {
    content: "<h2>A heading for this section</h2><p>Start writing here. Use the toolbar to add headings, bullet lists, links and bold text.</p>" as unknown as ReactNode,
    background: "white",
    image: "",
    imageAlt: "",
    imageCaption: "",
  },
  render: ({ content, background, image, imageAlt, imageCaption }) => (
    <Section bg={background} className="py-10 md:py-14">
      {image && (
        <figure className="mx-auto mb-10 max-w-4xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={imageAlt || ""} className="h-auto w-full rounded-xl shadow-lg ring-1 ring-black/10" />
          {imageCaption && <figcaption className={cn("mt-3 text-center text-xs", isDark(background) ? "text-white/60" : "text-muted-foreground")}>{imageCaption}</figcaption>}
        </figure>
      )}
      <div className="article-prose mx-auto max-w-3xl">{content}</div>
    </Section>
  ),
};
