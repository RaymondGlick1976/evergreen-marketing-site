import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageRender } from "@/components/PageRender";
import { SiteHeader } from "@/components/SiteHeader";
import { readNav } from "@/lib/nav";
import { listPageSlugs, readPage } from "@/lib/pages";
import { listPosts } from "@/lib/posts";
import { readSiteSettings } from "@/lib/site-settings";
import { canonicalFor, getRoot, isNoindex, jsonLdString, localBusinessJsonLd } from "@/lib/seo";

// Every JSON file in content/pages becomes a static HTML page. "home" is served at "/".
// (dynamicParams left at default so new pages preview in dev)

export function generateStaticParams() {
  return listPageSlugs().map((slug) => ({ slug: slug === "home" ? [] : [slug] }));
}

const toSlug = (parts?: string[]) => (parts && parts.length ? parts.join("/") : "home");

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const slug = toSlug((await params).slug);
  const site = readSiteSettings();
  const data = readPage(slug);
  const p = data ? getRoot(data) : {};
  const title = p.title || site.business.name;
  return {
    title,
    description: p.description || undefined,
    alternates: { canonical: canonicalFor(site, slug, p) },
    robots: isNoindex(slug, p) ? { index: false, follow: false } : undefined,
    openGraph: { title, description: p.description, url: canonicalFor(site, slug, p), type: "website", images: p.ogImage ? [p.ogImage] : undefined },
    twitter: { card: p.ogImage ? "summary_large_image" : "summary", title, description: p.description, images: p.ogImage ? [p.ogImage] : undefined },
  };
}

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const data = readPage(toSlug((await params).slug));
  if (!data) notFound();
  // The free audit ad page matches the ad's look and has no menu, so visitors stay on the offer
  if (data.content[0]?.type === "AuditHero") {
    return (
      <div className="audit-ad">
        <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700&display=swap" />
        <header className="border-b bg-white">
          <p className="mx-auto max-w-6xl px-5 py-4 text-lg font-bold text-[var(--navy)] md:px-8">{readSiteSettings().business.name}</p>
        </header>
        <PageRender data={data} posts={listPosts()} />
      </div>
    );
  }
  return (
    <>
      <SiteHeader name={readSiteSettings().business.name} nav={readNav()} />
      <PageRender data={data} posts={listPosts()} />
      {getRoot(data).localBusinessSchema !== "no" && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(localBusinessJsonLd(readSiteSettings())) }} />}
    </>
  );
}
