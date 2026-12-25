"use client";
import type { ComponentConfig } from "@puckeditor/core";
import type { ReactElement } from "react";
import { useSite } from "@/builder/components/SiteContext";
import { fillDeep, tokenValues } from "@/builder/lib/tokens";

/**
 * Wraps every block's render so plain text props have {phone}, {email}, {address}, {hours}
 * and {business} filled from Site settings. Field values keep the placeholders.
 * (Rich text is filled earlier, on the page data, in PageRender; see lib/tokens.ts.)
 */
function Filled({ render, props }: { render: (p: any) => ReactElement; props: any }) {
  const site = useSite();
  return render(fillDeep(props, tokenValues(site)));
}

export function withTokens<T extends Record<string, ComponentConfig<any>>>(components: T): T {
  const out = {} as Record<string, ComponentConfig<any>>;
  for (const [name, c] of Object.entries(components)) {
    const render = c.render as (p: any) => ReactElement;
    out[name] = { ...c, render: (props: any) => <Filled render={render} props={props} /> };
  }
  return out as T;
}
