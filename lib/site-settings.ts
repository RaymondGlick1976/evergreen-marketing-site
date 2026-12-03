import fs from "node:fs";
import path from "node:path";
import { mergeSite, type SiteSettings } from "./site-types";

export const SETTINGS_FILE = path.join(process.cwd(), "content", "site.json");

export function readSiteSettings(): SiteSettings {
  try {
    return mergeSite(JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")));
  } catch {
    return mergeSite({});
  }
}

export function writeSiteSettings(input: unknown): SiteSettings {
  const merged = mergeSite(input);
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2) + "\n", "utf8");
  return merged;
}
