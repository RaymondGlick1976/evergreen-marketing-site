import fs from "node:fs";
import path from "node:path";
import type { NavData } from "@/components/SiteHeader";

const NAV_FILE = path.join(process.cwd(), "content", "nav.json");

/** Top menu items. No content/nav.json (or an empty one) means no header is shown. */
export function readNav(): NavData {
  if (!fs.existsSync(NAV_FILE)) return { groups: [] };
  try {
    return JSON.parse(fs.readFileSync(NAV_FILE, "utf8")) as NavData;
  } catch {
    return { groups: [] };
  }
}
