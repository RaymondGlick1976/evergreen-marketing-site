import type { Data } from "@puckeditor/core";
import { fullAddress, siteUrl, type SiteSettings } from "./site-types";

type Root = { title?: string; description?: string; ogImage?: string; canonicalUrl?: string; noindex?: string; localBusinessSchema?: string };

/** Pages hidden from Google unless a page explicitly sets noindex = "no". */
export const NOINDEX_SLUGS = ["thank-you"];

export const getRoot = (data: Data): Root => ((data.root as { props?: Root } | undefined)?.props ?? (data.root as Root) ?? {}) as Root;

export const isNoindex = (slug: string, root: Root) => root.noindex === "yes" || (root.noindex === undefined && NOINDEX_SLUGS.includes(slug));

export const pagePath = (slug: string) => (slug === "home" ? "/" : `/${slug}/`);

export const canonicalFor = (site: SiteSettings, slug: string, root: Root) => (root.canonicalUrl?.trim() ? root.canonicalUrl.trim() : `${siteUrl(site)}${pagePath(slug)}`);

export function localBusinessJsonLd(site: SiteSettings): Record<string, unknown> {
  const b = site.business;
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    name: b.name,
    url: siteUrl(site),
    ...(b.phone ? { telephone: b.phone } : {}),
    ...(b.email ? { email: b.email } : {}),
    ...(fullAddress(b)
      ? {
          address: {
            "@type": "PostalAddress",
            ...(b.street ? { streetAddress: b.street } : {}),
            ...(b.city ? { addressLocality: b.city } : {}),
            ...(b.state ? { addressRegion: b.state } : {}),
            ...(b.postalCode ? { postalCode: b.postalCode } : {}),
            addressCountry: "US",
          },
        }
      : {}),
    ...(b.areaServed.length ? { areaServed: b.areaServed.map((name) => ({ "@type": "AdministrativeArea", name })) } : {}),
    ...(b.social.length ? { sameAs: b.social.map((s) => s.href).filter(Boolean) } : {}),
  };
}

export const jsonLdString = (obj: unknown) => JSON.stringify(obj).replace(/</g, "\\u003c");

export function articleJsonLd(site: SiteSettings, post: { title: string; description: string; date: string; author: string; image: string }, url: string): Record<string, unknown> {
  const abs = (u: string) => (u.startsWith("/") ? `${siteUrl(site)}${u}` : u);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    ...(post.description ? { description: post.description } : {}),
    ...(post.date ? { datePublished: post.date } : {}),
    ...(post.image ? { image: abs(post.image) } : {}),
    author: { "@type": post.author ? "Person" : "Organization", name: post.author || site.business.name },
    publisher: { "@type": "Organization", name: site.business.name },
    mainEntityOfPage: url,
  };
}
