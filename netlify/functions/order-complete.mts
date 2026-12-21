// /order-complete/ : where Stripe sends buyers. Kit buyers download here; subscribers get their sign-in links.
import type { Config, Context } from "@netlify/functions";
import { CRM_URL, PAGE_BUILDER_URL, RANK_LOGIN_URL, SUPPORT_EMAIL } from "../lib/catalog.mts";
import { page } from "../lib/page.mts";
import { getSession, isPaidKit, SESSION_ID, stripeClient, subscribedTools, usableKey } from "../lib/stripe.mts";

const mail = `<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>`;
const unconfirmed = (status: number) => page("Order not confirmed", `<h1>We couldn't confirm a completed payment</h1><p>If you just paid, wait a moment and refresh this page. Otherwise email ${mail} with your receipt and we'll sort it out.</p>`, status);

export async function handle(req: Request, key: string | null, isProduction: boolean): Promise<Response> {
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!SESSION_ID.test(id)) return unconfirmed(400);
  if (!key) return unconfirmed(503);
  let session;
  try { session = await getSession(stripeClient(key), id); } catch (e) { console.error("[order-complete]", (e as Error).message); return unconfirmed(403); }

  if (isPaidKit(session, isProduction)) {
    return page("Your CRM Starter Kit", `<h1>Thanks, your CRM Starter Kit is ready</h1>
<p>Download it below and bookmark this page. The link works again any time.</p>
<a class="btn" href="/starter-kit-download/?session_id=${encodeURIComponent(id)}">Download the Starter Kit (.zip)</a>
<h2>Getting started</h2><ol><li>Unzip the file and open <strong>SETUP.md</strong>. It takes about 30 minutes from zero to a working CRM.</li>
<li>You'll need free accounts at GitHub, Supabase, Netlify and Resend. Stripe and Google Calendar are optional.</li>
<li>Customizing with Claude Code or another AI assistant? Point it at <strong>CLAUDE.md</strong> first.</li>
<li>Your license covers one business. See <strong>LICENSE</strong>.</li></ol>
<p class="small">Lost this page later? Email ${mail} from the address you paid with. Would you rather have us install it? <a href="/pricing/#quote">Ask about basic CRM setup</a>.</p>`);
  }

  const tools = subscribedTools(session, isProduction);
  if (!tools.length) return unconfirmed(403);
  const steps = [
    tools.includes("crm") && `<li><strong>CRM:</strong> <a href="${CRM_URL}">create your login</a>.</li>`,
    (tools.includes("tracker") || tools.includes("audit")) && `<li><strong>Rank Tracker and SEO Audit:</strong> <a href="${RANK_LOGIN_URL}">sign in or create your login</a>.</li>`,
    tools.includes("pagebuilder") && `<li><strong>Page Builder:</strong> email ${mail} with your business name and we'll set up your site and login. After that, sign in at <a href="${PAGE_BUILDER_URL}">the Page Builder</a>.</li>`,
  ].filter(Boolean).join("");
  return page("Order complete", `<h1>Thanks, you're all set</h1><p>Use the <strong>same email you just ordered with</strong> for each login. That is how your plan is recognized.</p><ul>${steps}</ul><p class="small">Questions, changes or cancelling? Email ${mail}.</p>`);
}

export default async (req: Request, context: Context) => {
  const isProduction = context.deploy.context === "production";
  return handle(req, usableKey(Netlify.env.get("STRIPE_SECRET_KEY"), isProduction), isProduction);
};

export const config: Config = {
  path: ["/order-complete", "/order-complete/"],
  method: "GET",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
