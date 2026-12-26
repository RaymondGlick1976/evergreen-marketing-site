// /api/audit-task : the hourly audit task's only door. It can take the next request, look up that business, and hand back the PDF.
// It never gets the requester's email address, a key, or a way to send email to anyone.
import { createHash, timingSafeEqual } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import { auditDb, type TaskDb } from "../lib/audit.mts";
import { BadInput, collect, type Business } from "../lib/audit-data.mts";
import { approvalToken, realTools, reviewMail, sendAudit, type Tools } from "../lib/audit-mail.mts";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const hash = (s: string) => createHash("sha256").update(s).digest();
// The key is pasted by hand in two places, so forgive a repeated "Bearer", quotes and spaces around it.
const clean = (s: string) => s.trim().replace(/^(bearer\s+)+/i, "").replace(/^["'\s]+|["'\s]+$/g, "");
const UUID = /^[0-9a-f-]{36}$/;

export type Deps = { db: TaskDb; tools: Tools; taskKey: string; dbKey: string; origin: string; look: (kind: string, input: Record<string, unknown>, b: Business) => Promise<unknown> };

export async function handle(req: Request, d: Deps | null): Promise<Response> {
  if (!d) return json({ error: "Some settings are missing" }, 503);
  const given = clean(req.headers.get("authorization") ?? "");
  if (!given) return json({ error: "Not allowed: no key arrived" }, 401);
  if (!timingSafeEqual(hash(given), hash(d.taskKey))) return json({ error: "Not allowed: the key doesn't match" }, 401);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "Send JSON" }, 400); }
  const id = typeof b?.id === "string" && UUID.test(b.id) ? b.id : "";
  if (b?.action !== "claim" && !id) return json({ error: "id is needed" }, 400);
  const gone = () => json({ error: "This request isn't being worked on, or has used all its lookups" }, 409);

  try {
    switch (b.action) {
      case "claim": {
        const r = await d.db.task("claim");
        return json({ request: r && { id: r.id, business_name: r.business_name, listing_name: r.listing_name, place_id: r.place_id, address: r.address, town: r.town, website: r.website, phone: r.phone, attempt: r.attempts } });
      }
      case "data": {
        const r = await d.db.task("data", { id });
        return r ? json(await d.look(String(b.kind), b.input && typeof b.input === "object" ? b.input : {}, r)) : gone();
      }
      case "finish": {
        const pdf = Buffer.from(typeof b.pdf === "string" ? b.pdf : "", "base64");
        const problems = (Array.isArray(b.top_problems) ? b.top_problems : []).filter((p: unknown) => typeof p === "string" && p.trim()).slice(0, 3).map((p: string) => p.trim().slice(0, 300));
        const score = b.score === null ? null : b.score;
        if (pdf.subarray(0, 5).toString() !== "%PDF-" || pdf.length > 4_000_000) return json({ error: "pdf must be a base64 PDF under 4 MB" }, 400);
        if (score !== null && !(Number.isInteger(score) && score >= 0 && score <= 100)) return json({ error: "score must be 0 to 100, or null" }, 400);
        if (!problems.length) return json({ error: "top_problems is needed" }, 400);
        const path = `${id}.pdf`;
        const now = await d.db.task("get", { id });
        // "ready" means it was saved but the review email failed, so only that is tried again
        if (now?.status !== "running" && now?.status !== "ready") return gone();
        if (now.status === "running") await d.tools.savePdf(path, pdf);
        const r = now.status === "ready" ? now : await d.db.task("finish", { id, score, top_problems: problems, pdf_path: path });
        if (!r) return gone();
        if (r.auto_send && !r.is_test) return json({ result: (await sendAudit(id, d.db, d.tools)) ? "sent" : "already sent" });
        if (!r.review_email) return json({ error: "Saved, but review_email is not set" }, 500);
        await d.tools.send(reviewMail(r, problems, pdf, `${d.origin}/api/audit-approve?id=${id}&t=${approvalToken(id, d.dbKey)}`));
        return json({ result: "waiting for approval" });
      }
      case "fail": {
        const r = await d.db.task("fail", { id, reason: String(b.reason ?? "").slice(0, 500), retry: b.retry === true });
        return r ? json({ result: r.status }) : gone();
      }
      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    if (e instanceof BadInput) return json({ error: e.message }, 400);
    console.error("[audit-task]", b.action, b.kind ?? "", (e as Error).message);
    return json({ error: `Failed: ${(e as Error).message.slice(0, 200)}` }, 502);
  }
}

export default async (req: Request, context: Context) => {
  const e = (n: string) => Netlify.env.get(n) ?? "";
  const dbKey = e("AUDIT_DB_KEY"), taskKey = clean(e("AUDIT_TASK_KEY")), mail = e("AUDIT_MAIL_PASSWORD");
  const keys = { login: e("DATAFORSEO_LOGIN"), password: e("DATAFORSEO_PASSWORD"), speed: e("PAGESPEED_API_KEY") };
  if (!dbKey || taskKey.length < 20 || !mail || !keys.login || !keys.password || !keys.speed) return handle(req, null);
  return handle(req, {
    db: auditDb(dbKey, context.deploy.context !== "production"), tools: realTools(mail), taskKey, dbKey,
    origin: new URL(req.url).origin, look: (kind, input, b) => collect(kind, input, b, keys),
  });
};

export const config: Config = { path: "/api/audit-task", method: "POST", rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
