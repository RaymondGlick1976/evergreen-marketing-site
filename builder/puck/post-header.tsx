import type { ReactNode } from "react";
import { formatPostDate } from "@/lib/post-types";

/** Title, byline and featured image shown above every blog post. */
export function PostHeader({ title, author, date, featuredImage, children }: { title?: string; author?: string; date?: string; featuredImage?: string; children: ReactNode }) {
  const when = formatPostDate(date ?? "");
  return (
    <>
      <header className="bg-secondary py-12 md:py-16">
        <div className="mx-auto w-full max-w-3xl px-5 md:px-8">
          <a href="/blog/" className="text-sm font-semibold text-primary">← All posts</a>
          <h1 className="mt-3 text-4xl font-bold leading-tight md:text-5xl">{title || "Untitled post"}</h1>
          {(when || author) && <p className="mt-4 text-muted-foreground">{[when, author && `By ${author}`].filter(Boolean).join(" · ")}</p>}
        </div>
        {featuredImage && (
          <div className="mx-auto mt-8 w-full max-w-4xl px-5 md:px-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featuredImage} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" />
          </div>
        )}
      </header>
      {children}
    </>
  );
}
