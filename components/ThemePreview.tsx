import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { themeVars, type Theme } from "@/lib/themes";

/** Mini page that shows a theme (colors, fonts, corners) before saving. Uses the real UI components. */
export function ThemePreview({ theme, name }: { theme: Theme; name: string }) {
  const style = { ...themeVars(theme), background: "var(--background)", color: "var(--foreground)", fontFamily: "var(--site-font-body)" } as CSSProperties;
  const heading = { fontFamily: "var(--site-font-heading)" } as CSSProperties;
  return (
    <div style={style} className="overflow-hidden rounded-[var(--radius)] border text-left shadow-sm">
      <div className="bg-[var(--dark)] px-6 py-8 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{name || "Your business"}</p>
        <h3 style={heading} className="mt-2 text-2xl font-bold leading-tight md:text-3xl">A headline that sounds like you</h3>
        <p className="mt-2 max-w-md text-sm text-white/80">This is body text. Pick fonts and colors and watch this preview change.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm">Primary button</Button>
          <Button size="sm" variant="accent">Accent button</Button>
        </div>
      </div>
      <div className="bg-[var(--secondary)] px-6 py-6">
        <h4 style={heading} className="mb-3 text-lg font-bold">Services</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {["First service", "Second service"].map((t) => (
            <Card key={t}>
              <CardHeader className="p-4 pb-1"><CardTitle style={heading} className="text-base">{t}</CardTitle></CardHeader>
              <CardContent className="p-4 pt-0"><CardDescription>Short description of the service.</CardDescription></CardContent>
            </Card>
          ))}
        </div>
      </div>
      <div className="bg-[var(--dark-deep)] px-6 py-3 text-xs text-white/70">© {name || "Your business"}</div>
    </div>
  );
}
