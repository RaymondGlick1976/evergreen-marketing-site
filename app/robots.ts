import type { MetadataRoute } from "next";
import { readSiteSettings } from "@/lib/site-settings";
import { siteUrl } from "@/lib/site-types";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${siteUrl(readSiteSettings())}/sitemap.xml` };
}
