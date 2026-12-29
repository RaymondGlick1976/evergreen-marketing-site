"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type Slide = { src: string; alt: string };

/**
 * Hero photo that slowly cross-fades through extra photos.
 * The first photo loads like a normal image; the rest only load after the page has finished loading,
 * so they never delay the first paint. Pauses on hover/focus and when the tab is hidden, and does not
 * auto-advance for visitors who prefer reduced motion.
 */
export function HeroSlideshow({ slides, interval = 5500, className }: { slides: Slide[]; interval?: number; className?: string }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false); // extra slides mounted
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const [paused, setPaused] = useState(false);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = () => setReady(true);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  useEffect(() => {
    if (!ready || paused || reduced.current || slides.length < 2) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((i) => {
        const next = (i + 1) % slides.length;
        return loaded.has(next) ? next : i;
      });
    }, interval);
    return () => window.clearInterval(t);
  }, [ready, paused, slides.length, interval, loaded]);

  const markLoaded = (i: number) => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)));

  return (
    <div
      className={cn("relative", className)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Project photos"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius)] shadow-xl shadow-black/40">
        {slides.map((s, i) =>
          i === 0 || ready ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.src}
              src={s.src}
              alt={s.alt}
              width={800}
              height={600}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding="async"
              onLoad={() => markLoaded(i)}
              aria-hidden={i !== index}
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
                i === index ? "opacity-100" : "opacity-0",
              )}
            />
          ) : null,
        )}
      </div>
      {slides.length > 1 && (
        <div className="absolute inset-x-0 -bottom-9 flex justify-center gap-2">
          {slides.map((s, i) => (
            <button
              key={s.src}
              type="button"
              aria-label={`Show photo ${i + 1} of ${slides.length}`}
              aria-current={i === index}
              onClick={() => { setReady(true); if (loaded.has(i)) setIndex(i); else setTimeout(() => setIndex(i), 300); }}
              className={cn("h-2.5 rounded-full transition-all", i === index ? "w-6 bg-white" : "w-2.5 bg-white/45 hover:bg-white/70")}
            />
          ))}
        </div>
      )}
    </div>
  );
}
