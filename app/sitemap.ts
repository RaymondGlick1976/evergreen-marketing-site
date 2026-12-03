import type { MetadataRoute } from "next";
import { listPageSlugs, readPage } from "@/lib/pages";
import { readSiteSettings } from "@/lib/site-settings";
import { listPostSlugs, readPost } from "@/lib/posts";
import { postPath, postMetaFromData } from "@/lib/post-types";
import { siteUrl } from "@/lib/site-types";
import { getRoot, isNoindex, pagePath } from "@/lib/seo";

export const dynamic = "force-static";

// Every page that is not noindex goes into /sitemap.xml at build time.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl(readSiteSettings());
  const posts = listPostSlugs()
    .map((slug) => ({ slug, data: readPost(slug)! }))
    .filter((p) => getRoot(p.data).noindex !== "yes")
    .map((p) => ({ url: `${base}${postPath(p.slug)}`, lastModified: postMetaFromData(p.slug, p.data).date || undefined, changeFrequency: "yearly" as const, priority: 0.6 }));
  const pages = listPageSlugs()
    .filter((slug) => {
      const data = readPage(slug);
      return data && !isNoindex(slug, getRoot(data));
    })
    .map((slug) => ({ url: `${base}${pagePath(slug)}`, changeFrequency: "monthly" as const, priority: slug === "home" ? 1 : 0.7 }));
  return [...pages, ...posts];
}
