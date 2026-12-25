"use client";
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SITE, type SiteSettings } from "@/builder/lib/site-types";

const Ctx = createContext<SiteSettings>(DEFAULT_SITE);
export const SiteProvider = ({ value, children }: { value: SiteSettings; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
/** Site-wide settings (business info, services, locations, theme) from content/site.json. */
export const useSite = () => useContext(Ctx);
