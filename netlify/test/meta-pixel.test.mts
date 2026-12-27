import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { AUDIT_LEAD_KEY, metaPixelScript } from "../../lib/meta-pixel";

const ID = "123456789012345";

/** Runs the script as a page load would and returns the calls waiting for Meta's code. */
function load(hostname: string, store: Map<string, string>) {
  const window: any = {};
  const document = { createElement: () => ({}), getElementsByTagName: () => [{ parentNode: { insertBefore() {} } }] };
  const sessionStorage = { getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k) };
  const code = metaPixelScript(ID, "https://evergreenleadsmachine.com").replaceAll("\nfbq(", "\nwindow.fbq(").replaceAll(";fbq(", ";window.fbq(");
  vm.runInNewContext(code, { window, document, sessionStorage, location: { hostname } });
  return Array.from(window.fbq?.queue ?? [], (a: ArrayLike<unknown>) => Array.from(a).slice(0, 2).join(" "));
}

test("a saved request counts as one lead, and a reload does not count again", () => {
  const store = new Map([[AUDIT_LEAD_KEY, "1"]]);
  assert.deepEqual(load("evergreenleadsmachine.com", store).slice(-2), ["track PageView", "track Lead"]);
  assert.deepEqual(load("www.evergreenleadsmachine.com", store).slice(-1), ["track PageView"]);
});

test("nothing runs on previews, or without an ID", () => {
  assert.deepEqual(load("deploy-preview-1--site.netlify.app", new Map()), []);
  assert.equal(metaPixelScript("", "https://evergreenleadsmachine.com"), "");
  assert.throws(() => metaPixelScript("abc", "https://evergreenleadsmachine.com"));
});
