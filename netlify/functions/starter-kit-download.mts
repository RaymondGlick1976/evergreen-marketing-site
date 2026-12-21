// /starter-kit-download/ : sends the current kit to paid buyers only.
import type { Config, Context } from "@netlify/functions";
import { SUPPORT_EMAIL } from "../lib/catalog.mts";
import { page } from "../lib/page.mts";
import { getSession, isPaidKit, SESSION_ID, stripeClient, usableKey } from "../lib/stripe.mts";

const REPO = "RaymondGlick1976/contractor-crm-starter";
const sorry = (text: string, status: number) => page("Download", `<h1>Your download isn't ready</h1><p>${text}</p><p>Email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> with your receipt and we'll send it to you.</p>`, status);

/** KIT_GITHUB_TOKEN (read-only, this repo) is needed once the kit's repo is private. */
export const fetchKit = (token: string | undefined) => token
  ? fetch(`https://api.github.com/repos/${REPO}/zipball/main`, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "evergreen-marketing-site", "X-GitHub-Api-Version": "2022-11-28" } })
  : fetch(`https://codeload.github.com/${REPO}/zip/refs/heads/main`);

export async function handle(req: Request, key: string | null, isProduction: boolean, token: string | undefined): Promise<Response> {
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!SESSION_ID.test(id)) return sorry("This link is missing its order number.", 400);
  if (!key) return sorry("Downloads are briefly unavailable. Please try again shortly.", 503);
  try {
    if (!isPaidKit(await getSession(stripeClient(key), id), isProduction)) return sorry("We couldn't find a completed Starter Kit payment for this link.", 403);
  } catch (e) {
    console.error("[starter-kit-download]", (e as Error).message);
    return sorry("We couldn't confirm this payment.", 403);
  }
  const file = await fetchKit(token).catch(() => null);
  if (!file?.ok || !file.body) {
    console.error("[starter-kit-download] GitHub", file?.status ?? "unreachable");
    return sorry("Your payment is confirmed, but the file couldn't be fetched just now. Please try again in a minute.", 502);
  }
  return new Response(file.body, { headers: { "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="contractor-crm-starter.zip"', "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, usableKey(Netlify.env.get("STRIPE_SECRET_KEY"), isProduction), isProduction, Netlify.env.get("KIT_GITHUB_TOKEN"));
};

export const config: Config = {
  path: ["/starter-kit-download", "/starter-kit-download/"],
  method: "GET",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
