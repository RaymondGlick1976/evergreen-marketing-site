import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Bg = "white" | "cream" | "dark";

const bgClass: Record<Bg, string> = {
  white: "bg-background text-foreground",
  cream: "bg-secondary text-secondary-foreground",
  dark: "bg-[var(--dark)] [background:var(--dark-bg)] text-white",
};

export const isDark = (bg: Bg) => bg === "dark";

export function Section({ bg = "white", id, children, className }: { bg?: Bg; id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("py-16 md:py-24", bgClass[bg], className)}>
      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">{children}</div>
    </section>
  );
}

/** Renders text with simple [label](/url) links. Only site paths, #anchors, https: and tel: links are turned into links. */
export function linkify(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(((?:\/|#|https?:\/\/|tel:)[^)\s]*)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={m.index} href={m[2]} className="font-semibold text-primary underline underline-offset-2 hover:opacity-80">
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** The same text with [label](url) links reduced to their labels (for structured data). */
export const stripLinks = (text: string) => text.replace(/\[([^\]]+)\]\([^)\s]*\)/g, "$1");

export function SectionHeading({ heading, intro, bg = "white", center = true }: { heading?: string; intro?: string; bg?: Bg; center?: boolean }) {
  if (!heading && !intro) return null;
  return (
    <div className={cn("mb-10 max-w-3xl md:mb-14", center && "mx-auto text-center")}>
      {heading && <h2 className="text-3xl font-bold md:text-4xl">{heading}</h2>}
      {intro && <p className={cn("mt-4 text-lg leading-relaxed", isDark(bg) ? "text-white/80" : "text-muted-foreground")}>{linkify(intro)}</p>}
    </div>
  );
}

export const gridCols: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};
