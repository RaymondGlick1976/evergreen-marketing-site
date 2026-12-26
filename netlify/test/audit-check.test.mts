import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { dataForSeoCheck } from "../lib/audit.mts";

const reply = (status: number, body: object) => mock.method(globalThis, "fetch", async () => Response.json(body, { status }));

test("DataForSEO check: works, refused login, no credit", async () => {
  reply(200, { tasks: [{ status_code: 20000, result: [{ money: { balance: 1 } }] }] });
  assert.equal(await dataForSeoCheck("a", "b"), "works");
  reply(401, { status_code: 40100 });
  assert.equal(await dataForSeoCheck("a", "b"), "failed: 401 40100");
  reply(200, { tasks: [{ status_code: 20000, result: [{ money: { balance: 0 } }] }] });
  assert.equal(await dataForSeoCheck("a", "b"), "signs in, but has no credit");
  mock.restoreAll();
});
