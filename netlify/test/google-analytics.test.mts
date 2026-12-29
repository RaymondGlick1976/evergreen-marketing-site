import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { GA_AUDIT_LEAD_KEY, googleAnalyticsScript } from "../../lib/google-analytics";

const SITE = "https://evergreenleadsmachine.com";

/** Runs the script as a page load would and returns what is waiting for Google's code, and the scripts added. */
function load(hostname: string, globalPrivacyControl = false, store = new Map<string, string>()) {
  const added: string[] = [], window: any = { dataLayer: [] };
  const document = { referrer: `${SITE}/order-complete/?session_id=cs_live_1`, createElement: () => ({}), head: { appendChild: (s: { src: string }) => added.push(s.src) } };
  const gtag = (...a: unknown[]) => window.dataLayer.push(a);
  const sessionStorage = { getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k) };
  vm.runInNewContext(googleAnalyticsScript("G-ABC1234567", SITE), { window, document, sessionStorage, dataLayer: window.dataLayer, gtag, location: { hostname }, navigator: { globalPrivacyControl } });
  return { added, calls: window.dataLayer as any[][] };
}

test("the live site loads Google Analytics once, without the order's address or ad features", () => {
  for (const host of ["evergreenleadsmachine.com", "www.evergreenleadsmachine.com"]) {
    const { added, calls } = load(host);
    assert.deepEqual(added, ["https://www.googletagmanager.com/gtag/js?id=G-ABC1234567"]);
    const [, id, options] = calls.find((c) => c[0] === "config")!;
    assert.equal(id, "G-ABC1234567");
    assert.deepEqual({ ...options }, { allow_google_signals: false, allow_ad_personalization_signals: false, page_referrer: `${SITE}/order-complete/` });
  }
});

test("a saved audit request counts as one lead, and a reload does not count again", () => {
  const store = new Map([[GA_AUDIT_LEAD_KEY, "1"]]), leads = () => load("evergreenleadsmachine.com", false, store).calls.filter((c) => c[1] === "generate_lead").length;
  assert.equal(leads(), 1);
  assert.equal(leads(), 0);
});

test("nothing runs on previews, for Global Privacy Control, or without an ID", () => {
  assert.deepEqual(load("deploy-preview-1--site.netlify.app").added, []);
  assert.deepEqual(load("evergreenleadsmachine.com", true).added, []);
  assert.equal(googleAnalyticsScript("", SITE), "");
  assert.throws(() => googleAnalyticsScript("UA-1", SITE));
});
