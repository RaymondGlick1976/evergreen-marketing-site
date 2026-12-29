"use client";
import { useState } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { MoveHorizontal } from "lucide-react";
import { backgroundField, columnsField, imageField } from "../fields";
import { Section, SectionHeading, gridCols, isDark, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type BeforeAfterProps = {
  heading: string;
  intro: string;
  columns: number;
  aspect: string;
  initialPosition: number;
  background: Bg;
  pairs: { beforeImage: string; afterImage: string; beforeLabel: string; afterLabel: string; caption: string }[];
};

function Slider({ before, after, beforeLabel, afterLabel, initial, aspect, alt }: { before: string; after: string; beforeLabel: string; afterLabel: string; initial: number; aspect: string; alt: string }) {
  const [pos, setPos] = useState(initial);
  return (
    <div className="relative w-full select-none overflow-hidden rounded-xl bg-muted shadow-md" style={{ aspectRatio: aspect.replace("/", " / ") }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={`${alt} after`} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before} alt={`${alt} before`} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} draggable={false} />
      {beforeLabel && <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/65 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white">{beforeLabel}</span>}
      {afterLabel && <span className="pointer-events-none absolute right-3 top-3 rounded bg-black/65 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white">{afterLabel}</span>}
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
        <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-primary shadow-lg">
          <MoveHorizontal className="h-5 w-5" />
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.currentTarget.value))}
        aria-label="Drag to compare before and after"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

export const BeforeAfter: ComponentConfig<BeforeAfterProps> = {
  label: "Before / After Slider",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    columns: columnsField([1, 2]),
    aspect: {
      type: "select",
      label: "Image shape",
      options: [
        { label: "Wide 16:9", value: "16/9" },
        { label: "Classic 3:2", value: "3/2" },
        { label: "Standard 4:3", value: "4/3" },
      ],
    },
    initialPosition: { type: "number", label: "Starting slider position (0-100)", min: 0, max: 100 },
    background: backgroundField,
    pairs: {
      type: "array",
      label: "Before / after pairs",
      getItemSummary: (i) => i.caption || "Pair",
      defaultItemProps: { beforeImage: "/images/before.svg", afterImage: "/images/after.svg", beforeLabel: "Before", afterLabel: "After", caption: "" },
      arrayFields: {
        beforeImage: imageField("Before image"),
        afterImage: imageField("After image"),
        beforeLabel: { type: "text", label: "Before label" },
        afterLabel: { type: "text", label: "After label" },
        caption: { type: "text", label: "Caption" },
      },
    },
  },
  defaultProps: {
    heading: "See the difference",
    intro: "Drag the slider to compare before and after.",
    columns: 1,
    aspect: "16/9",
    initialPosition: 50,
    background: "cream",
    pairs: [
      { beforeImage: "/images/before.svg", afterImage: "/images/after.svg", beforeLabel: "Before", afterLabel: "After", caption: "Describe this project" },
    ],
  },
  render: ({ heading, intro, columns, aspect, initialPosition, background, pairs }) => (
    <Section bg={background} id="before-after">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <div className={cn("mx-auto grid gap-8", gridCols[columns] ?? gridCols[1], columns === 1 && "max-w-4xl")}>
        {pairs?.map((p, i) => (
          <figure key={i}>
            <Slider before={p.beforeImage} after={p.afterImage} beforeLabel={p.beforeLabel} afterLabel={p.afterLabel} initial={initialPosition ?? 50} aspect={aspect ?? "16/9"} alt={p.caption || "Cabinet refacing"} />
            {p.caption && <figcaption className={cn("mt-3 text-center text-sm", isDark(background) ? "text-white/70" : "text-muted-foreground")}>{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </Section>
  ),
};
