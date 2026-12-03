import type { Data } from "@puckeditor/core";

/** A blog post is Puck data (like a page) whose root props hold the post details. */
export type PostMeta = { slug: string; title: string; date: string; author: string; excerpt: string; featuredImage: string };

export const POST_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isValidPostSlug = (s: string) => POST_SLUG_RE.test(s);
export const postPath = (slug: string) => `/blog/${slug}/`;

export function postMetaFromData(slug: string, data: Data): PostMeta {
  const p = ((data.root as { props?: Record<string, unknown> } | undefined)?.props ?? {}) as Record<string, string | undefined>;
  return { slug, title: p.title ?? slug, date: p.date ?? "", author: p.author ?? "", excerpt: p.excerpt ?? p.description ?? "", featuredImage: p.featuredImage ?? "" };
}

export function formatPostDate(iso: string): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";
}

/** Newest first; posts without a date go last. */
export const sortPosts = (list: PostMeta[]) => [...list].sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.slug.localeCompare(b.slug));
