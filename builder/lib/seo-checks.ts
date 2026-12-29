import type { Data } from "@puckeditor/core";
import type { SiteSettings } from "./site-types.ts";

export type Level = "good" | "warn" | "bad";
export type Check = { level: Level; text: string };
type Block = { type: string; props: Record<string, unknown> };
type Root = { title?: string; description?: string; canonicalUrl?: string; noindex?: string; localBusinessSchema?: string };

const rootOf = (d: Data): Root => ((d.root as { props?: Root } | undefined)?.props ?? (d.root as Root) ?? {}) as Root;

function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => k !== "id" && strings(x, out));
  return out;
}

export function seoChecks(data: Data, site: SiteSettings): { title: string; description: string; checks: Check[]; score: number } {
  const root = rootOf(data);
  const blocks = (data.content ?? []) as unknown as Block[];
  const title = (root.title ?? "").trim();
  const description = (root.description ?? "").trim();
  const checks: Check[] = [];
  const localKeywords = [site.business.city, site.business.state, ...site.business.areaServed].filter(Boolean);
  const add = (level: Level, text: string) => checks.push({ level, text });

  // Title
  if (!title) add("bad", "Add a page title. It is the blue link in Google results.");
  else if (title.length < 30) add("warn", `Title is short (${title.length} characters). Aim for 30 to 60.`);
  else if (title.length > 60) add("warn", `Title is long (${title.length} characters) and may be cut off. Aim for 30 to 60.`);
  else add("good", `Title length is good (${title.length} characters).`);
  if (title && localKeywords.length && !localKeywords.some((k) => title.toLowerCase().includes(k.toLowerCase()))) add("warn", `Title does not mention a place (${localKeywords.slice(0, 3).join(", ")}). Local searches reward a town or state.`);

  // Description
  if (!description) add("bad", "Add a meta description. It is the gray text under the title in Google.");
  else if (description.length < 120) add("warn", `Description is short (${description.length} characters). Aim for 120 to 160.`);
  else if (description.length > 160) add("warn", `Description is long (${description.length} characters) and may be cut off. Aim for 120 to 160.`);
  else add("good", `Description length is good (${description.length} characters).`);

  // Headings
  const heroes = blocks.filter((b) => b.type === "Hero");
  if (heroes.length === 0) add("bad", "No Hero block, so the page has no H1 heading. Add a Hero at the top.");
  else if (heroes.length > 1) add("warn", `${heroes.length} Hero blocks means ${heroes.length} H1 headings. Use one per page.`);
  else if (!String(heroes[0].props.headline ?? "").trim()) add("bad", "The Hero headline is empty, so the H1 is blank.");
  else add("good", "One H1 heading (from the Hero).");

  // Images
  const noAlt = blocks.filter((b) => b.type === "Gallery").flatMap((b) => (b.props.images as { alt?: string }[]) ?? []).filter((i) => !i.alt?.trim()).length;
  if (noAlt) add("bad", `${noAlt} gallery image(s) have no alt text. Describe each photo for Google and screen readers.`);
  const hasImages = blocks.some((b) => b.type === "Gallery" || b.type === "BeforeAfter");
  if (!hasImages) add("warn", "No Gallery or Before/After block. Real project photos help rankings and trust.");

  // Placeholders
  const all = strings(blocks.map((b) => b.props));
  if (all.some((s) => /\/images\/[^"]*\.svg/.test(s))) add("warn", "Placeholder SVG images are still in use. Replace them with real photos.");
  if (all.some((s) => /^SAMPLE/i.test(s.trim()))) add("bad", "Sample testimonials are still on the page. Replace them with real reviews.");
  if (all.some((s) => /555-0100/.test(s))) add("warn", "The placeholder phone number (413) 555-0100 is still on the page.");
  if (all.some((s) => /@example\.com/.test(s))) add("warn", "The placeholder email hello@example.com is still on the page.");

  // Content depth and conversion
  const words = all.filter((s) => s.includes(" ") && !/^(https?:|\/|#)/.test(s)).join(" ").split(/\s+/).filter(Boolean).length;
  if (words < 300) add("warn", `About ${words} words of copy. Pages under roughly 300 words can look thin to Google.`);
  else add("good", `About ${words} words of copy.`);
  const hasForm = blocks.some((b) => b.type === "QuoteForm" || (b.type === "BookingEmbed" && String(b.props.embedUrl ?? "").trim()));
  const linksToForm = all.some((s) => /^(\/[^\s]*)?#(quote|book|contact)$/.test(s.trim()) || /^\/contact(-us)?\/?$/.test(s.trim()));
  if (hasForm) add("good", "Contact form present.");
  else if (linksToForm) add("good", "Links to a contact form.");
  else add("warn", "No contact form on this page. Add a Quote Form or Booking form block (or link to one) so visitors can reach you.");
  if (blocks.some((b) => b.type === "FAQ" && b.props.addSchema === "yes")) add("good", "FAQ structured data is on (can earn expandable answers in Google).");

  // Technical settings
  if (root.noindex === "yes") add("bad", "This page is set to noindex, so Google will not list it.");
  if (root.localBusinessSchema !== "no") add("good", "LocalBusiness structured data is on.");
  else add("warn", "LocalBusiness structured data is off for this page.");
  if (!site.business.phone) add("warn", "No phone number in Site Settings, so it is left out of the structured data.");
  if (!site.business.city) add("warn", "No city in Site Settings, so the business address is incomplete in the structured data.");

  const score = Math.round((checks.filter((c) => c.level === "good").length / checks.length) * 100);
  return { title, description, checks, score };
}
