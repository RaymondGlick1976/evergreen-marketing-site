// /api/audit-approve : Raymond's page to send or skip a finished audit. Opening the link sends nothing; only the button does.
import type { Config, Context } from "@netlify/functions";
import { auditDb, type TaskDb } from "../lib/audit.mts";
import { esc, realTools, sendAudit, tokenOk, type Tools } from "../lib/audit-mail.mts";

const page = (title: string, body: string, status = 200) =>
  new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>body{font:17px/1.5 Arial,sans-serif;color:#14202e;max-width:560px;margin:48px auto;padding:0 20px}h1{font-size:26px}button{font:bold 16px Arial;padding:14px 20px;border-radius:6px;border:1px solid #15803d;background:#15803d;color:#fff;margin:0 10px 10px 0}button.no{background:#fff;color:#14202e;border-color:#a9bcb1}</style><h1>${esc(title)}</h1>${body}</html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

export async function handle(req: Request, d: { db: TaskDb; tools: Tools; dbKey: string } | null): Promise<Response> {
  if (!d) return page("Not available", "<p>Some settings are missing.</p>", 503);
  const q = new URL(req.url).searchParams, id = q.get("id") ?? "", t = q.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id) || !tokenOk(id, t, d.dbKey)) return page("This link doesn't work", "<p>Open it again from the email.</p>", 403);
  try {
    if (req.method === "POST") {
      const choice = (await req.formData()).get("choice");
      if (choice === "send") return (await sendAudit(id, d.db, d.tools)) ? page("Sent", "<p>The audit is on its way.</p>") : page("Nothing sent", "<p>This audit was already sent or skipped.</p>", 409);
      if (choice === "skip") return (await d.db.task("decline", { id })) ? page("Skipped", "<p>It won't be sent.</p>") : page("Nothing changed", "<p>This audit was already sent or skipped.</p>", 409);
      return page("Please choose", "<p>Go back and pick a button.</p>", 400);
    }
    const r = await d.db.task("get", { id });
    if (r?.status !== "ready") return page("Nothing to do", `<p>This audit is already ${r?.status === "sent" ? "sent" : "closed"}.</p>`);
    const to = r.is_test ? `This is a test, so it goes to you at ${r.review_email}.` : `It goes to ${r.email}.`;
    return page(`Send the audit for ${r.business_name}?`, `<p>Score: ${r.score ?? "not scored"}. The PDF is in the email you came from.</p><p>${esc(to)}</p><form method="post"><button name="choice" value="send">Send it</button><button class="no" name="choice" value="skip">Don't send it</button></form>`);
  } catch (e) {
    console.error("[audit-approve]", (e as Error).message);
    return page("It wasn't sent", "<p>Something went wrong. Please try again in a few minutes.</p>", 502);
  }
}

export default async (req: Request, context: Context) => {
  const dbKey = Netlify.env.get("AUDIT_DB_KEY"), mail = Netlify.env.get("AUDIT_MAIL_PASSWORD");
  return handle(req, dbKey && mail ? { db: auditDb(dbKey, context.deploy.context !== "production"), tools: realTools(mail), dbKey } : null);
};

export const config: Config = { path: "/api/audit-approve", method: ["GET", "POST"], rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] } };
