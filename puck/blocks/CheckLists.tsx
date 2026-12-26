import type { ComponentConfig } from "@puckeditor/core";
import { Check } from "lucide-react";
import { ICONS, ICON_NAMES } from "../icons";
import { backgroundField } from "../fields";
import { Section, SectionHeading, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type CheckListsProps = {
  heading: string;
  intro: string;
  background: Bg;
  groups: { title: string; icon: string; items: string }[];
  note: string;
};

export const CheckLists: ComponentConfig<CheckListsProps> = {
  label: "Checklists side by side",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    background: backgroundField,
    groups: {
      type: "array",
      label: "Lists",
      getItemSummary: (i) => i.title || "List",
      defaultItemProps: { title: "New list", icon: "star", items: "First item\nSecond item" },
      arrayFields: {
        title: { type: "text", label: "Title" },
        icon: { type: "select", label: "Icon", options: ICON_NAMES.map((k) => ({ label: k, value: k })) },
        items: { type: "textarea", label: "Items, one per line" },
      },
    },
    note: { type: "textarea", label: "Note under the lists (blank = hide)" },
  },
  defaultProps: { heading: "What we check", intro: "", background: "white", groups: [{ title: "Your website", icon: "home", items: "First item\nSecond item" }], note: "" },
  render: ({ heading, intro, background, groups, note }) => (
    <Section bg={background} id="what-we-check">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        {groups?.map((g, i) => {
          const Icon = ICONS[g.icon as keyof typeof ICONS];
          return (
            <div key={i}>
              <h3 className="flex items-center gap-3 border-b-2 border-primary pb-3 text-xl font-bold">
                {Icon && <Icon className="h-6 w-6 text-primary" aria-hidden />} {g.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {g.items.split("\n").map((t) => t.trim()).filter(Boolean).map((t, j) => (
                  <li key={j} className="flex items-start gap-3">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={3} aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      {note && <p className={cn("mt-10 max-w-3xl", isDark(background) ? "text-white/80" : "text-muted-foreground")}>{note}</p>}
    </Section>
  ),
};
