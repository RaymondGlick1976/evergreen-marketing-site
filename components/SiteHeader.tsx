"use client";
import { useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NavLink = { label: string; href: string };
/** A group with an href and no links is a plain menu link (no dropdown). */
export type NavGroup = { label: string; href?: string; links: NavLink[] };
export type NavData = { groups: NavGroup[]; cta?: NavLink; secondaryCta?: NavLink };

/** Site-wide top menu. Edit the items in content/nav.json. Dropdowns open on hover, focus or tap. */
export function SiteHeader({ name, nav }: { name: string; nav: NavData }) {
  const [open, setOpen] = useState(false);
  if (!nav.groups?.length) return null;
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
        <a href="/" className="font-[family-name:var(--site-font-heading)] text-lg font-bold leading-tight">
          {name}
        </a>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center">
            {nav.groups.map((g, i) => g.href && !g.links.length ? (
              <li key={g.label}>
                <a href={g.href} className="block whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold hover:bg-muted">{g.label}</a>
              </li>
            ) : (
              <li key={g.label} className="group relative">
                <button type="button" aria-haspopup="true" className="flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold hover:bg-muted">
                  {g.label}
                  <ChevronDown className="h-4 w-4 transition-transform group-focus-within:rotate-180 group-hover:rotate-180" />
                </button>
                <div
                  className={cn(
                    "invisible absolute top-full z-50 w-72 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100",
                    i >= nav.groups.length / 2 ? "right-0" : "left-0"
                  )}
                >
                  <ul className="rounded-lg border bg-card p-2 shadow-lg">
                    {g.links.map((l) => (
                      <li key={l.href}>
                        <a href={l.href} className="block rounded-md px-3 py-2 text-sm hover:bg-muted">
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </nav>

        {(nav.cta || nav.secondaryCta) && (
          <div className="hidden items-center gap-2 xl:flex">
            {nav.secondaryCta && (
              <Button asChild size="sm" variant="outline">
                <a href={nav.secondaryCta.href}>{nav.secondaryCta.label}</a>
              </Button>
            )}
            {nav.cta && (
              <Button asChild size="sm">
                <a href={nav.cta.href}>{nav.cta.label}</a>
              </Button>
            )}
          </div>
        )}

        <button
          type="button"
          className="rounded-md p-2 hover:bg-muted lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav aria-label="Main" className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t bg-background px-5 py-3 lg:hidden">
          {nav.groups.map((g) => g.href && !g.links.length ? (
            <a key={g.label} href={g.href} className="block border-b py-3 font-semibold last:border-b-0">{g.label}</a>
          ) : (
            <details key={g.label} className="group border-b last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-semibold [&::-webkit-details-marker]:hidden">
                {g.label}
                <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="pb-3">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="block rounded-md px-3 py-2 hover:bg-muted">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          {nav.cta && (
            <Button asChild className="mt-3 w-full">
              <a href={nav.cta.href} onClick={() => setOpen(false)}>{nav.cta.label}</a>
            </Button>
          )}
          {nav.secondaryCta && (
            <Button asChild variant="outline" className="my-3 w-full">
              <a href={nav.secondaryCta.href}>{nav.secondaryCta.label}</a>
            </Button>
          )}
        </nav>
      )}
    </header>
  );
}
