"use client";
import { useEffect, useState } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { X } from "lucide-react";
import { backgroundField, columnsField, imageField } from "../fields";
import { Section, SectionHeading, gridCols, type Bg } from "../section";
import { cn } from "@/lib/utils";

export type GalleryProps = {
  heading: string;
  intro: string;
  columns: number;
  background: Bg;
  /** "sheet" shows each image whole in a tall tile (color charts, spec sheets). Missing = "photo". */
  shape?: "photo" | "sheet";
  images: { src: string; alt: string; caption: string }[];
};

function GalleryGrid({ images, columns, shape }: { images: GalleryProps["images"]; columns: number; shape?: GalleryProps["shape"] }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const active = open !== null ? images[open] : null;
  const sheet = shape === "sheet";
  return (
    <>
      <div className={cn("grid gap-4", gridCols[columns] ?? gridCols[3], sheet && columns === 2 && "mx-auto max-w-4xl")}>
        {images?.map((img, i) => (
          <button key={i} type="button" onClick={() => setOpen(i)} className={cn("group relative overflow-hidden rounded-xl bg-muted text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", sheet ? "border bg-card" : "aspect-[4/3]")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.src} alt={img.alt} loading="lazy" className={cn("w-full transition-transform duration-500", !sheet && "h-full", sheet ? "aspect-[7/9] object-contain" : "object-cover group-hover:scale-105")} />
            {img.caption && <span className={cn("text-sm", sheet ? "block border-t px-4 py-3 text-center font-semibold text-card-foreground" : "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 font-medium text-white")}>{img.caption}</span>}
          </button>
        ))}
      </div>
      {active && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={() => setOpen(null)}>
          <button type="button" aria-label="Close" className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" onClick={() => setOpen(null)}>
            <X className="h-6 w-6" />
          </button>
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.src} alt={active.alt} className="max-h-[80vh] w-auto rounded-lg object-contain" />
            {active.caption && <figcaption className="mt-3 text-center text-white/85">{active.caption}</figcaption>}
          </figure>
        </div>
      )}
    </>
  );
}

export const Gallery: ComponentConfig<GalleryProps> = {
  label: "Gallery",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    columns: columnsField([2, 3, 4]),
    background: backgroundField,
    shape: {
      type: "radio",
      label: "Image shape",
      options: [
        { label: "Photos (cropped to 4:3)", value: "photo" },
        { label: "Sheets (whole image, tall)", value: "sheet" },
      ],
    },
    images: {
      type: "array",
      label: "Images",
      getItemSummary: (i) => i.caption || i.alt || "Image",
      defaultItemProps: { src: "/images/gallery-1.svg", alt: "Describe this photo", caption: "" },
      arrayFields: {
        src: imageField("Image"),
        alt: { type: "text", label: "Alt text (describe the photo)" },
        caption: { type: "text", label: "Caption (optional)" },
      },
    },
  },
  defaultProps: {
    heading: "Recent projects",
    intro: "A few of our recent projects. Tap any photo to enlarge.",
    columns: 3,
    background: "white",
    shape: "photo",
    images: [
      { src: "/images/gallery-1.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-2.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-3.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-4.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-5.svg", alt: "Describe this photo", caption: "" },
      { src: "/images/gallery-6.svg", alt: "Describe this photo", caption: "" },
    ],
  },
  render: ({ heading, intro, columns, background, shape, images }) => (
    <Section bg={background} id="gallery">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <GalleryGrid images={images ?? []} columns={columns} shape={shape} />
    </Section>
  ),
};
