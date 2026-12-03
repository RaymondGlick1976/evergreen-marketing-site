import type { ComponentConfig } from "@puckeditor/core";
import type { ReactNode } from "react";
import { backgroundField } from "../fields";
import { Section, type Bg } from "../section";

export type ArticleTextProps = { content: ReactNode; background: Bg };

export const ArticleText: ComponentConfig<ArticleTextProps> = {
  label: "Article text",
  fields: {
    content: { type: "richtext", label: "Text (headings, lists, links, bold)" },
    background: backgroundField,
  },
  defaultProps: {
    content: "<h2>A heading for this section</h2><p>Start writing here. Use the toolbar to add headings, bullet lists, links and bold text.</p>" as unknown as ReactNode,
    background: "white",
  },
  render: ({ content, background }) => (
    <Section bg={background} className="py-10 md:py-14">
      <div className="article-prose mx-auto max-w-3xl">{content}</div>
    </Section>
  ),
};
