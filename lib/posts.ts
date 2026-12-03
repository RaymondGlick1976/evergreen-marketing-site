import fs from "node:fs";
import path from "node:path";
import type { Data } from "@puckeditor/core";
import { isValidPostSlug, postMetaFromData, sortPosts, type PostMeta } from "./post-types";

export const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export function listPostSlugs(): string[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, "")).filter(isValidPostSlug);
}

export function readPost(slug: string): Data | null {
  if (!isValidPostSlug(slug)) return null;
  const file = path.join(POSTS_DIR, `${slug}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Data) : null;
}

export function listPosts(): PostMeta[] {
  return sortPosts(listPostSlugs().map((slug) => postMetaFromData(slug, readPost(slug)!)).filter((p) => p.title !== undefined));
}
