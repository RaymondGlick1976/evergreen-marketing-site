import type { ComponentConfig } from "@puckeditor/core";
import { ShieldCheck } from "lucide-react";
import { ICONS, ICON_NAMES } from "../icons";
import { cn } from "@/lib/utils";

export type TrustBarProps = {
  background: "primary" | "dark" | "cream";
  items: { icon: string; title: string; text: string }[];
};

const bgClass = {
  primary: "bg-[color-mix(in_srgb,var(--primary)_88%,black)] text-white",
  dark: "bg-[var(--dark)] text-white",
  cream: "bg-secondary text-secondary-foreground border-y border-border",
};

/** A slim band of icon + short promise items, meant to sit right under the Hero. */
export const TrustBar: ComponentConfig<TrustBarProps> = {
  label: "Trust bar",
  fields: {
    background: {
      type: "radio",
      label: "Band color",
      options: [
        { label: "Main color", value: "primary" },
        { label: "Dark", value: "dark" },
        { label: "Light", value: "cream" },
      ],
    },
    items: {
      type: "array",
      label: "Items (3 or 4 look best)",
      getItemSummary: (i) => i.title || "Item",
      defaultItemProps: { icon: "shield-check", title: "Licensed & insured", text: "Peace of mind on every job" },
      arrayFields: {
        icon: { type: "select", label: "Icon", options: ICON_NAMES.map((k) => ({ label: k, value: k })) },
        title: { type: "text", label: "Title" },
        text: { type: "text", label: "Short line under the title (optional)" },
      },
    },
  },
  defaultProps: {
    background: "primary",
    items: [
      { icon: "shield-check", title: "Licensed & insured", text: "Peace of mind on every job" },
      { icon: "clock", title: "Fast, on-time service", text: "When you need us most" },
      { icon: "star", title: "5-star rated", text: "Trusted by your neighbors" },
      { icon: "map-pin", title: "Locally owned", text: "Proudly serving our community" },
    ],
  },
  render: ({ background, items }) => {
    const light = background === "cream";
    return (
      <section className={cn(bgClass[background] ?? bgClass.primary)}>
        <ul className={cn("mx-auto grid max-w-6xl gap-x-6 gap-y-5 px-5 py-6 md:px-8 md:py-7", items?.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-3")}>
          {items?.map((item, i) => {
            const Icon = ICONS[item.icon] ?? ShieldCheck;
            return (
              <li key={i} className="flex items-center gap-3">
                <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full border", light ? "border-primary/30 text-primary" : "border-white/35 text-white")}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-bold md:text-base">{item.title}</span>
                  {item.text && <span className={cn("block text-xs md:text-sm", light ? "text-muted-foreground" : "text-white/75")}>{item.text}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    );
  },
};
