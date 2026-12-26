// Emails for finished audits: one to Raymond with Send and Don't send, one to the business with its PDF.
import { createHmac, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";
import { getStore } from "@netlify/blobs";
import { MAILBOX, type AuditRow, type TaskDb } from "./audit.mts";

export type Mail = { to: string; bcc?: string; subject: string; text: string; html: string; attachments: { filename: string; content: Buffer; contentType: string }[] };
export type Tools = { send(m: Mail): Promise<void>; loadPdf(path: string): Promise<Buffer | null>; savePdf(path: string, pdf: Buffer): Promise<void> };

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const line = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export function realTools(password: string): Tools {
  const pdfs = () => getStore({ name: "free-audits", consistency: "strong" });
  return {
    async send(m) {
      const t = nodemailer.createTransport({ ...MAILBOX, auth: { user: MAILBOX.user, pass: password }, connectionTimeout: 10000, socketTimeout: 20000 });
      await t.sendMail({ from: { name: "Evergreen Leads Machine", address: MAILBOX.user }, ...m });
    },
    async loadPdf(path) {
      const b = await pdfs().get(path, { type: "arrayBuffer" });
      return b && Buffer.from(b);
    },
    async savePdf(path, pdf) {
      await pdfs().set(path, new Blob([new Uint8Array(pdf)]));
    },
  };
}

export const approvalToken = (id: string, key: string) => createHmac("sha256", key).update(`approve:${id}`).digest("hex");
export function tokenOk(id: string, token: string, key: string): boolean {
  const want = Buffer.from(approvalToken(id, key)), got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
}

function build(to: string, subject: string, paragraphs: string[], pdf: Buffer, business: string, extraHtml = "", extraText = ""): Mail {
  const filename = `${line(business).replace(/[^\p{L}\p{N} &'-]+/gu, "").slice(0, 60) || "Business"} audit.pdf`;
  return {
    to, subject: line(subject).slice(0, 150),
    text: [...paragraphs, ...(extraText ? [extraText] : [])].join("\n\n"),
    html: `<div style="font:16px/1.5 Arial,sans-serif;color:#14202e;max-width:600px">${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}${extraHtml}</div>`,
    attachments: [{ filename, content: pdf, contentType: "application/pdf" }],
  };
}

export function reviewMail(r: AuditRow, problems: string[], pdf: Buffer, link: string): Mail {
  const to = r.is_test ? "This is a test, so it will only be sent to you." : `It will go to ${r.email}.`;
  return build(r.review_email!, `Check this audit: ${r.business_name}`, [
    `The free audit for ${r.business_name} is attached. Score: ${r.score ?? "not scored"}${r.score == null ? "" : " out of 100"}.`,
    ...problems.map((p, i) => `${i + 1}. ${p}`),
    `Nothing has been sent to the business yet. ${to}`,
  ], pdf, r.business_name, `<p><a href="${esc(link)}" style="display:inline-block;background:#15803d;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Send it or skip it</a></p>`, `Send it or skip it: ${link}`);
}

export function auditMail(r: AuditRow, pdf: Buffer): Mail {
  const to = r.is_test ? r.review_email! : r.email;
  const foot = `Evergreen Leads Machine, ${r.postal_address}. You're getting this because you asked for a free audit at evergreenleadsmachine.com. Reply "stop" and we won't email you again.`;
  const mail = build(to, `${r.is_test ? "[Test] " : ""}Your free audit for ${r.business_name}`, [
    "Hi,",
    `Your free audit for ${r.business_name} is attached.${r.score == null ? "" : ` Your overall score is ${r.score} out of 100.`}`,
    "Start with \"What to do first\". It lists the fixes in order, with the ones that matter most at the top.",
    "If you have a question or would like help with any of it, just reply to this email.",
    "Evergreen Leads Machine",
  ], pdf, r.business_name, `<p style="font-size:12px;color:#4a5a68">${esc(foot)}</p>`, foot);
  // Raymond gets a hidden copy of everything a business is sent
  return !r.is_test && r.review_email ? { ...mail, bcc: r.review_email } : mail;
}

/** Sends a ready audit once. Returns false when it was already sent, skipped or isn't ready. */
export async function sendAudit(id: string, db: TaskDb, tools: Tools): Promise<boolean> {
  const r = await db.task("sending", { id });
  if (!r) return false;
  try {
    if (r.is_test && !r.review_email) throw new Error("review_email is not set");
    if (!r.postal_address) throw new Error("postal_address is not set");
    const pdf = r.pdf_path ? await tools.loadPdf(r.pdf_path) : null;
    if (!pdf) throw new Error("The PDF is missing");
    await tools.send(auditMail(r, pdf));
  } catch (e) {
    await db.task("unsent", { id, reason: (e as Error).message });
    throw e;
  }
  await db.task("sent", { id });
  return true;
}
