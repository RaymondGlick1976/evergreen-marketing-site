// /api/audit-check : says whether each free audit setting works. Previews only; never shows a value or an account detail.
import type { Config, Context } from "@netlify/functions";
import nodemailer from "nodemailer";
import { dataForSeoCheck, MAILBOX } from "../lib/audit.mts";

const get = (name: string) => Netlify.env.get(name) ?? "";
async function tell(set: boolean, check: () => Promise<string>): Promise<string> {
  if (!set) return "not set";
  try {
    return await check();
  } catch (e) {
    const err = e as { name?: string; code?: string; responseCode?: number };
    return `failed: ${err.responseCode ?? err.code ?? err.name ?? "error"}`;
  }
}

export default async (_req: Request, context: Context) => {
  if (context.deploy.context === "production") return new Response("Not found", { status: 404 });
  const login = get("DATAFORSEO_LOGIN"), password = get("DATAFORSEO_PASSWORD"), speed = get("PAGESPEED_API_KEY"), mail = get("AUDIT_MAIL_PASSWORD");
  const [dataForSeo, pageSpeed, mailbox] = await Promise.all([
    tell(!!login && !!password, () => dataForSeoCheck(login, password)),
    tell(!!speed, async () => {
      const url = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${new URLSearchParams({ url: "https://example.com", strategy: "mobile", key: speed })}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
      return res.ok ? "works" : `failed: ${res.status}`;
    }),
    // Signs in only; sends nothing
    tell(!!mail, async () => {
      await nodemailer.createTransport({ ...MAILBOX, auth: { user: MAILBOX.user, pass: mail }, connectionTimeout: 10000 }).verify();
      return "works";
    }),
  ]);
  return Response.json({ dataForSeo, pageSpeed, mailbox, database: get("AUDIT_DB_KEY") ? "set" : "not set", taskKey: !get("AUDIT_TASK_KEY") ? "not set" : get("AUDIT_TASK_KEY").length < 20 ? "too short" : "set" }, { headers: { "Cache-Control": "no-store" } });
};

export const config: Config = { path: "/api/audit-check", method: "GET", rateLimit: { windowLimit: 3, windowSize: 60, aggregateBy: ["domain"] } };
