import fs from "node:fs";
import path from "node:path";
import type { Data } from "@puckeditor/core";

export const PAGES_DIR = path.join(process.cwd(), "content", "pages");
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const RESERVED_SLUGS = ["settings", "admin", "api"];
export const isValidSlug = (s: string) => SLUG_RE.test(s) && !RESERVED_SLUGS.includes(s);

export function listPageSlugs(): string[] {
  if (!fs.existsSync(PAGES_DIR)) return [];
  return fs
    .readdirSync(PAGES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .filter(isValidSlug)
    .sort((a, b) => (a === "home" ? -1 : b === "home" ? 1 : a.localeCompare(b)));
}

export function readPage(slug: string): Data | null {
  if (!isValidSlug(slug)) return null;
  const file = path.join(PAGES_DIR, `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as Data;
}

export function writePage(slug: string, data: Data) {
  if (!isValidSlug(slug)) throw new Error("Invalid slug");
  fs.mkdirSync(PAGES_DIR, { recursive: true });
  fs.writeFileSync(path.join(PAGES_DIR, `${slug}.json`), JSON.stringify(data, null, 2) + "\n", "utf8");
}

export function deletePage(slug: string) {
  if (!isValidSlug(slug)) throw new Error("Invalid slug");
  const file = path.join(PAGES_DIR, `${slug}.json`);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}

/** "home" is served at "/", everything else at "/<slug>/" */
export const slugToPath = (slug: string) => (slug === "home" ? "/" : `/${slug}/`);
