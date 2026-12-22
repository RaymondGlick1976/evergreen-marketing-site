import test from "node:test";
import assert from "node:assert/strict";
import { buildPrompt, check, emptyDetails, normalize } from "../../lib/setup-prompt.ts";
const good = { ...emptyDetails, business: "Smith & Sons", email: "a@smith.com", github: "smithroofing", site: "smith-crm" };

test("tidies pasted links", () => {
  const n = normalize({ ...good, github: "https://github.com/smithroofing/x", supabase: "https://supabase.com/dashboard/project/abcdefghijklmnopqrst/settings", site: "https://Smith-CRM.netlify.app/", domain: "info@www.Smith.com".replace("www.", "") });
  assert.deepEqual([n.github, n.supabase, n.site, n.domain], ["smithroofing", "abcdefghijklmnopqrst", "smith-crm", "smith.com"]);
  assert.equal(normalize({ ...good, supabase: "https://abcdefghijklmnopqrst.supabase.co" }).supabase, "abcdefghijklmnopqrst");
});
test("needs only four boxes; optional ones can be blank", () => {
  assert.deepEqual(check(good), {});
  assert.deepEqual(Object.keys(check(emptyDetails)).sort(), ["business", "email", "github", "site"]);
  assert.ok(check({ ...good, supabase: "my project" }).supabase); assert.ok(check({ ...good, domain: "smith" }).domain);
});
test("refuses secret keys in any box", () => {
  for (const k of ["sb_secret_abc", "eyJhbGciOiJIUzI1NiIs", "re_AbCd12345", "ghp_abcdef", "nfp_abc", "sk_live_abc", "sk-ant-abc"]) for (const f of ["business", "github", "supabase", "site", "domain"] as const) assert.match(check({ ...good, [f]: k })[f]!, /secret key/, `${f} ${k}`);
  for (const ok of ["More Roofing", "Re_Bath", "Sky Decks"]) assert.equal(check({ ...good, business: ok }).business, undefined, ok);
});
test("prompt matches the choices, with steps numbered in order", () => {
  const p = buildPrompt(good);
  assert.match(p, /Create a new project on Supabase's free plan/); assert.match(p, /onboarding@resend\.dev/); assert.doesNotMatch(p, /Stripe|Google Calendar|undefined|false/);
  const q = buildPrompt({ ...good, supabase: "abcdefghijklmnopqrst", domain: "smith.com", appName: "Smith CRM", stripe: true, google: true });
  assert.match(q, /ref "abcdefghijklmnopqrst"/); assert.match(q, /EMAIL_FROM=notifications@smith\.com/); assert.match(q, /called "Smith CRM"/); assert.match(q, /section 7/); assert.match(q, /section 8/);
  for (const t of [p, q]) { const nums = [...t.split("STEPS\n")[1].matchAll(/^(\d+)\. /gm)].map((m) => +m[1]); assert.deepEqual(nums, nums.map((_, i) => i + 1)); }
});
