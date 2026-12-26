import assert from "node:assert/strict";
import { test } from "node:test";
import { handle as task, type Deps } from "../functions/audit-task.mts";
import { handle as approve } from "../functions/audit-approve.mts";
import { page, publicIp } from "../lib/audit-data.mts";
import { approvalToken, type Mail } from "../lib/audit-mail.mts";
import type { AuditAction, AuditRow } from "../lib/audit.mts";

const ID = "00000000-0000-4000-8000-000000000001", KEY = "task-key-for-tests-1234", PDF = Buffer.from("%PDF-1.7 test").toString("base64");
function setup(over: Partial<AuditRow> = {}, mailFails = false) {
  const row = { id: ID, is_test: false, business_name: "Joe & <Sons>", listing_name: "Joe", place_id: "p", address: "", town: "", website: "https://joe.example", phone: "", email: "owner@joe.example", marketing_ok: false, ad: {}, status: "running", score: null, pdf_path: null, attempts: 1, auto_send: false, review_email: "raymond@review.example", postal_address: "1 Test St", ...over } as AuditRow;
  const move: Partial<Record<AuditAction, [string, string]>> = { finish: ["running", "ready"], sending: ["ready", "sending"], sent: ["sending", "sent"], unsent: ["sending", "ready"], decline: ["ready", "failed"], fail: ["running", "failed"] };
  const mails: Mail[] = [], files = new Map<string, Buffer>();
  const deps: Deps = {
    taskKey: KEY, dbKey: "db", origin: "https://site.example", look: async (kind) => ({ kind }),
    db: { async task(a, p: any) {
      const m = move[a];
      if (m) { if (row.status !== m[0]) return null; row.status = m[1]; }
      if (a === "finish") Object.assign(row, { score: p.score, pdf_path: p.pdf_path });
      return { ...row };
    } },
    tools: { async send(m) { if (mailFails) throw new Error("mail down"); mails.push(m); }, async loadPdf(p) { return files.get(p) ?? null; }, async savePdf(p, b) { files.set(p, b); } },
  };
  const call = (body: object, key = KEY) => task(new Request("https://site.example/api/audit-task", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: JSON.stringify(body) }), deps);
  const finish = () => call({ action: "finish", id: ID, score: 50, top_problems: ["No reviews"], pdf: PDF });
  const click = (choice: string, t = approvalToken(ID, "db")) => approve(new Request(`https://site.example/api/audit-approve?id=${ID}&t=${t}`, { method: "POST", body: new URLSearchParams({ choice }) }), deps);
  const open = () => approve(new Request(`https://site.example/api/audit-approve?id=${ID}&t=${approvalToken(ID, "db")}`), deps);
  return { row, mails, call, finish, click, open, deps };
}

test("a wrong key gets nothing", async () => assert.equal((await setup().call({ action: "claim" }, "wrong")).status, 401));

test("a key pasted with quotes, spaces or a second Bearer still works", async () => {
  const { deps } = setup();
  const ask = (authorization: string) => task(new Request("https://site.example/api/audit-task", { method: "POST", headers: { authorization }, body: '{"action":"claim"}' }), deps);
  for (const h of [deps.taskKey, `bearer ${deps.taskKey}`, `Bearer Bearer ${deps.taskKey}`, `Bearer "${deps.taskKey}" `]) assert.equal((await ask(h)).status, 200, h);
  for (const h of ["", "Bearer", "Bearer x"]) assert.equal((await ask(h)).status, 401, h);
});

test("the task never sees the requester's email", async () => {
  const body = await (await setup().call({ action: "claim" })).text();
  assert.ok(!body.includes("owner@") && !body.includes("raymond@"));
});

test("a finished audit goes only to Raymond until the button is pressed, then once to the business", async () => {
  const s = setup();
  assert.equal((await s.finish()).status, 200);
  assert.deepEqual(s.mails.map((m) => m.to), ["raymond@review.example"]);
  assert.equal((await s.open()).status, 200);
  assert.equal(s.mails.length, 1);
  assert.equal((await s.click("send", "bad")).status, 403);
  assert.equal((await s.click("send")).status, 200);
  assert.equal((await s.click("send")).status, 409);
  assert.deepEqual(s.mails.map((m) => m.to), ["raymond@review.example", "owner@joe.example"]);
  assert.ok(s.mails[1].html.includes("1 Test St") && !s.mails[1].html.includes("<Sons>"));
});

test("a test audit never goes to the address on the form, even with auto-send on", async () => {
  const s = setup({ is_test: true, auto_send: true });
  await s.finish();
  await s.click("send");
  assert.deepEqual(s.mails.map((m) => m.to), ["raymond@review.example", "raymond@review.example"]);
});

test("auto-send skips the approval step", async () => {
  const s = setup({ auto_send: true });
  await s.finish();
  assert.deepEqual(s.mails.map((m) => [m.to, m.bcc]), [["owner@joe.example", "raymond@review.example"]]);
  assert.ok(!s.mails[0].html.includes("raymond@"));
});

test("skipping sends nothing, and a mail failure can be tried again", async () => {
  const s = setup({ status: "ready", pdf_path: "x" });
  assert.equal((await s.click("skip")).status, 200);
  assert.equal((await s.click("send")).status, 409);
  const f = setup({}, true);
  assert.equal((await f.finish()).status, 502);
  assert.equal((await f.finish()).status, 502); // the review email can be asked for again
  assert.equal((await f.click("send")).status, 502);
  assert.equal(f.row.status, "ready");
});

test("bad results are refused", async () => {
  const s = setup();
  for (const x of [{ pdf: "aGk=" }, { score: 101 }, { top_problems: [] }])
    assert.equal((await s.call({ action: "finish", id: ID, score: 50, top_problems: ["a"], pdf: PDF, ...x })).status, 400);
  assert.equal(s.row.status, "running");
});

test("only the business's own site on the open internet can be opened", async () => {
  await assert.rejects(page("https://other.example/", "https://joe.example"));
  await assert.rejects(page("/", "https://joe.example", async () => ["127.0.0.1"]));
  for (const ip of ["10.0.0.1", "169.254.169.254", "192.168.1.1", "172.20.0.1", "::1", "fd00::1", "::ffff:127.0.0.1"]) assert.equal(publicIp(ip), false, ip);
  for (const ip of ["8.8.8.8", "2606:4700::1", "172.32.0.1"]) assert.equal(publicIp(ip), true, ip);
});
