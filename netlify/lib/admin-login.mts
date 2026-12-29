// Passcode sign-in shared by the private pages Raymond uses. Each page has its own cookie, limited to its own path.
import { createHmac, timingSafeEqual } from "node:crypto";
import { page } from "./page.mts";

const HOURS = 12;
export const MIN_PASSCODE = 12;

export const same = (a: string, b: string) => {
  const h = (s: string) => createHmac("sha256", "compare").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};

export type AdminArea = { title: string; path: string; name: string };

export const backTo = (path: string, cookie?: string) => new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store", ...(cookie ? { "Set-Cookie": cookie } : {}) } });

/** Returns the sign-in page or redirect to send, or null when the visitor is signed in. */
export function adminGate(area: AdminArea, req: Request, passcode: string | undefined, data: FormData | null, now: number): Response | null {
  const { title, path, name } = area;
  const cookie = name.replaceAll("-", "_");
  const sign = (expires: string) => createHmac("sha256", passcode!).update(`${name}:${expires}`).digest("hex");
  const login = (error = "", status = 200) => page(title, `<h1>${title}</h1><form method="post" action="${path}">${error ? `<div class="err" role="alert">${error}</div>` : ""}
<p><label>Passcode<input type="password" name="passcode" required autocomplete="current-password"></label></p><button class="btn" name="do" value="login">Sign in</button></form>`, status);

  if (!passcode || passcode.length < MIN_PASSCODE) return page(title, `<h1>Not set up yet</h1><p>Add a variable named ADMIN_PASSCODE in Netlify, at least ${MIN_PASSCODE} characters long, then redeploy the site.</p>`, 503);
  if (data?.get("do") === "login") {
    if (!same(String(data.get("passcode") ?? ""), passcode)) return login("That passcode isn't right.", 401);
    const expires = String(now + HOURS * 3600_000);
    return backTo(path, `${cookie}=${expires}.${sign(expires)}; Path=${path}; Max-Age=${HOURS * 3600}; HttpOnly; Secure; SameSite=Strict`);
  }
  const [expires, sig] = (new RegExp(`(?:^|;\\s*)${cookie}=([0-9]+)\\.([0-9a-f]{64})(?:;|$)`).exec(req.headers.get("cookie") ?? "") ?? []).slice(1);
  if (!expires || Number(expires) <= now || !same(sig, sign(expires))) return login("", data ? 401 : 200);
  if (data?.get("do") === "logout") return backTo(path, `${cookie}=; Path=${path}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);
  return null;
}
