// The only lookups the hourly audit task can make. It never sees the keys, and it can only open the business's own website.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type Business = { place_id: string | null; business_name: string; listing_name: string; address: string | null; town: string | null; website: string | null };
export type Keys = { login: string; password: string; speed: string };
type Input = Record<string, unknown>;
export class BadInput extends Error {}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bareHost = (h: string) => h.toLowerCase().replace(/^www\./, "");

async function dfs(path: string, keys: Keys, task?: object): Promise<any> {
  const res = await fetch(`https://api.dataforseo.com/v3/${path}`, {
    method: task ? "POST" : "GET",
    headers: { Authorization: `Basic ${Buffer.from(`${keys.login}:${keys.password}`).toString("base64")}`, "Content-Type": "application/json" },
    body: task ? JSON.stringify([task]) : undefined,
    signal: AbortSignal.timeout(45000),
  });
  const t = (await res.json().catch(() => ({}))).tasks?.[0];
  if (!res.ok || !t) throw new Error(`DataForSEO: ${res.status}`);
  return t;
}
/** 40102 = nothing found; 20100 = accepted; 40601/40602 = still working */
function result(t: any): any {
  if (t.status_code === 40102) return { found: false };
  if (t.status_code === 40601 || t.status_code === 40602) return { waiting: true };
  if (t.status_code !== 20000) throw new Error(`DataForSEO: ${t.status_code} ${t.status_message}`);
  return t.result?.[0] ?? { found: false };
}

function place(i: Input): object {
  const lat = Number(i.lat), lng = Number(i.lng);
  if (i.lat == null || i.lng == null || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) throw new BadInput("lat and lng are needed");
  return { lat, lng };
}
function words(i: Input): string {
  const k = text(i.keyword, 100);
  if (k.length < 3) throw new BadInput("keyword is needed");
  return k;
}
const pick = (o: any, keys: string[]) => Object.fromEntries(keys.filter((k) => o?.[k] != null).map((k) => [k, o[k]]));

/** True for addresses on the open internet. */
export function publicIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
    return v4 ? publicIp(v4[1]) : /^[23]/.test(ip);
  }
  const [a, b] = ip.split(".").map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19)));
}

/** A page of the business's own website, as sent by its server. */
export async function page(raw: string, website: string, resolve: (h: string) => Promise<string[]> = async (h) => (await lookup(h, { all: true })).map((x) => x.address)) {
  const site = bareHost(new URL(website).hostname);
  let url = new URL(raw, website);
  const hops: string[] = [];
  for (let n = 0; n < 6; n++) {
    const host = bareHost(url.hostname);
    if (!/^https?:$/.test(url.protocol) || url.port || url.username || !(host === site || host.endsWith(`.${site}`)))
      return hops.length ? { hops, leftSite: url.href } : Promise.reject(new BadInput("Only the business's own website can be opened"));
    if (!(await resolve(url.hostname)).every(publicIp)) throw new BadInput("That address can't be opened");
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36" }, signal: AbortSignal.timeout(20000) });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      hops.push(`${res.status} ${url.href}`);
      url = new URL(next, url);
      continue;
    }
    const type = res.headers.get("content-type") ?? "";
    if (!/text|xml|json/.test(type)) return { hops, url: url.href, status: res.status, type };
    const body = await res.text();
    return { hops, url: url.href, status: res.status, type, robots: res.headers.get("x-robots-tag"), length: body.length, body: body.slice(0, 700_000) };
  }
  return { hops, tooManyRedirects: true };
}

export async function collect(kind: string, i: Input, b: Business, keys: Keys): Promise<unknown> {
  const us = { location_name: "United States", language_code: "en" };
  const listing = b.place_id ? `place_id:${b.place_id}` : `${b.listing_name} ${b.town ?? ""}`.trim();
  switch (kind) {
    case "profile": {
      const r = result(await dfs("business_data/google/my_business_info/live", keys, { ...us, keyword: listing }));
      return r.items?.[0] ?? r;
    }
    case "maps": {
      const { lat, lng } = place(i) as any;
      const r = result(await dfs("serp/google/maps/live/advanced", keys, { keyword: words(i), language_code: "en", location_coordinate: `${lat},${lng},13z`, depth: 40 }));
      return { checked: r.datetime, items: (r.items ?? []).filter((x: any) => x.type === "maps_search").map((x: any) => pick(x, ["rank_group", "title", "place_id", "rating", "category", "address", "domain", "total_photos", "is_claimed", "work_hours"])) };
    }
    case "search": {
      const { lat, lng } = place(i) as any;
      const r = result(await dfs("serp/google/organic/live/advanced", keys, { keyword: words(i), language_code: "en", location_coordinate: `${lat},${lng},20000`, device: "mobile", os: "android", depth: 50 }));
      return { checked: r.datetime, items: (r.items ?? []).filter((x: any) => ["organic", "local_pack"].includes(x.type)).map((x: any) => pick(x, ["type", "rank_group", "title", "url", "domain", "description"])) };
    }
    case "reviews_start":
    case "posts_start": {
      const path = kind === "reviews_start" ? "reviews" : "my_business_updates";
      const t = await dfs(`business_data/google/${path}/task_post`, keys, {
        ...us, priority: 2, ...(kind === "reviews_start" ? { ...(b.place_id ? { place_id: b.place_id } : { keyword: listing }), depth: 50, sort_by: "newest" } : { keyword: listing, depth: 20 }),
      });
      if (t.status_code !== 20100) throw new Error(`DataForSEO: ${t.status_code} ${t.status_message}`);
      return { task: t.id };
    }
    case "reviews":
    case "posts": {
      const id = text(i.task, 60);
      if (!/^[\w-]{20,60}$/.test(id)) throw new BadInput("task is needed");
      const r = result(await dfs(`business_data/google/${kind === "reviews" ? "reviews" : "my_business_updates"}/task_get/${id}`, keys));
      if (kind === "posts" || !r.items) return r;
      // No reviewer names: they must not reach the report
      return { ...pick(r, ["title", "rating", "reviews_count"]), items: r.items.map((x: any) => ({ rating: x.rating?.value, date: x.timestamp, text: (x.review_text ?? "").slice(0, 400), replied: !!x.owner_answer, replyDate: x.owner_timestamp })) };
    }
    case "speed": {
      if (!b.website) throw new BadInput("There is no website");
      const url = new URL(text(i.url, 500) || b.website, b.website);
      const site = bareHost(new URL(b.website).hostname), host = bareHost(url.hostname);
      if (host !== site && !host.endsWith(`.${site}`)) throw new BadInput("Only the business's own website can be tested");
      const q = new URLSearchParams({ url: url.href, strategy: "mobile", key: keys.speed });
      for (const c of ["performance", "accessibility", "seo"]) q.append("category", c);
      const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(55000) });
      if (!res.ok) throw new Error(`PageSpeed: ${res.status}`);
      const l = (await res.json()).lighthouseResult;
      return {
        url: l.finalUrl, time: l.fetchTime,
        scores: Object.fromEntries(Object.entries(l.categories).map(([k, c]: [string, any]) => [k, c.score == null ? null : Math.round(c.score * 100)])),
        problems: Object.values(l.audits).filter((a: any) => a.score != null && a.score < 0.9).map((a: any) => pick(a, ["id", "title", "score", "displayValue"])),
        phonePicture: l.fullPageScreenshot?.screenshot?.data ?? l.audits["final-screenshot"]?.details?.data ?? null,
      };
    }
    case "page":
      if (!b.website) throw new BadInput("There is no website");
      return page(text(i.url, 500) || b.website, b.website);
    default:
      throw new BadInput("Unknown lookup");
  }
}
