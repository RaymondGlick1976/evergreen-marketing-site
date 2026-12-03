// Builds starter pages from each block's defaultProps. Run: npm run seed  (won't overwrite existing files unless --force)
import fs from "node:fs";
import path from "node:path";
import { config } from "../puck/config";

const force = process.argv.includes("--force");
type Block = [type: keyof typeof config.components, overrides?: Record<string, unknown>];

const block = ([type, overrides = {}]: Block, i: number) => ({
  type,
  props: { id: `${type}-${i + 1}`, ...(config.components[type].defaultProps as object), ...overrides },
});

const APP = "https://rank.evergreenleadsmachine.com";
const EBOOK = "https://example.com/replace-with-gbp-ebook-signup"; // PLACEHOLDER: Kit landing page for the free GBP ebook

const pages: Record<string, { title: string; description: string; blocks: Block[] }> = {
  home: {
    title: "Evergreen Leads Machine | Lead Tools for Local Businesses",
    description: "Rank tracking, SEO audits, a contractor CRM and a page builder for local service businesses. Start with a free Google Maps ranking scan.",
    blocks: [
      ["Hero", {
        eyebrow: "For local service businesses",
        headline: "Run your own lead machine. Stop renting shared leads.",
        subheadline: "Four simple tools to get found on Google, turn visits into inquiries and follow up on every lead. Use one, or run the whole machine.",
        primaryCtaLabel: "Check my Google Maps ranking",
        primaryCtaHref: `${APP}/#quick-scan`,
        secondaryCtaLabel: "See pricing",
        secondaryCtaHref: "#pricing",
        backgroundImage: "",
        overlay: "dark",
        badges: [{ text: "Free scan, no account" }, { text: "No setup fees" }, { text: "Cancel any time" }],
      }],
      ["Services", {
        heading: "Four tools. One machine.",
        intro: "Each tool works on its own. Together they cover finding, converting and following up.",
        columns: 4,
        source: "custom",
        items: [
          { title: "Rank Tracker", description: "See where you show up on Google Maps, street by street, and watch it improve week by week.", icon: "star", linkLabel: "See pricing", linkHref: "#pricing" },
          { title: "SEO Audit", description: "On-page checks, content scores and page plans that tell you exactly what to fix.", icon: "ruler", linkLabel: "See pricing", linkHref: "#pricing" },
          { title: "CRM", description: "Quotes, invoices, pipeline and follow-up in one place, with AI employees included.", icon: "layers", linkLabel: "See pricing", linkHref: "#pricing" },
          { title: "Page Builder", description: "Start from a template and build a fast local-business website with blocks.", icon: "home", linkLabel: "See pricing", linkHref: "#pricing" },
        ],
      }],
      ["Pricing", {
        anchor: "pricing",
        heading: "Pick one tool, or save with the bundle",
        intro: "Monthly, or annual for about 30% less. Page Builder is priced per client site.",
        columns: 4,
        background: "cream",
        plans: [
          { name: "CRM", description: "LedgerLine CRM with AI employees included.", price: "$29", period: "/month", note: "or $240/year ($20/month)", features: "Quotes, invoices and pipeline\nBooking and follow-up emails\nCustomer portal\nAI employees: bring your own Claude API key", ctaLabel: "Get the CRM", ctaHref: `${APP}/tracker`, highlight: "no", badge: "" },
          { name: "Rank Tracker", description: "Google Maps heatmap rank tracking.", price: "$29", period: "/month", note: "or $240/year ($20/month)", features: "Heatmap history\nCompetitor tracking\nEmailed reports\nWeekly keyword re-checks", ctaLabel: "Get Rank Tracker", ctaHref: `${APP}/tracker`, highlight: "no", badge: "" },
          { name: "SEO Audit", description: "Know exactly what to fix on your site.", price: "$29", period: "/month", note: "or $240/year ($20/month)", features: "On-page SEO checks\nContent Score\nPage plans\nFull website audits", ctaLabel: "Get SEO Audit", ctaHref: `${APP}/tracker`, highlight: "no", badge: "" },
          { name: "Page Builder", description: "Your own site from a template. Priced per client site.", price: "$29", period: "/month per site", note: "or $240/year per site", features: "Pick a template and make it yours\nEdit with the block page builder\nOne subscription per site", ctaLabel: "Get Page Builder", ctaHref: `${APP}/tracker`, highlight: "no", badge: "" },
        ],
      }],
      ["Pricing", {
        anchor: "bundle",
        heading: "",
        intro: "",
        columns: 1,
        background: "cream",
        plans: [
          { name: "The Evergreen Bundle", description: "CRM, Rank Tracker, SEO Audit and one Page Builder site. Worth $116/month bought separately.", price: "$59", period: "/month", note: "or $588/year ($49/month). Extra sites are $29/month each.", features: "CRM with AI employees\nRank Tracker\nSEO Audit\n1 Page Builder site included", ctaLabel: "Get the Bundle", ctaHref: `${APP}/tracker`, highlight: "yes", badge: "Best value" },
        ],
      }],
      ["ProcessSteps", {
        heading: "Built on five pillars",
        intro: "Every Evergreen tool serves one of five connected pillars. Paid ads come last, only when you have the capacity.",
        layout: "horizontal",
        background: "white",
        steps: [
          { title: "Google Business Profile", description: "Be easy to find and trust on the map.", duration: "Pillar 1" },
          { title: "Website and SEO", description: "Turn local searches into inquiries.", duration: "Pillar 2" },
          { title: "CRM and follow-up", description: "Reply fast and never lose a lead.", duration: "Pillar 3" },
          { title: "Social proof", description: "Reviews and projects build recognition.", duration: "Pillar 4" },
          { title: "Paid ads (optional)", description: "Add demand only when you are ready.", duration: "Pillar 5" },
        ],
      }],
      ["CTABanner", {
        heading: "Free ebook: get found on Google Maps",
        text: "Our guide to setting up and optimizing your Google Business Profile, the first pillar. Plain steps you can finish this week.",
        buttonLabel: "Send me the free ebook",
        buttonHref: EBOOK,
        style: "forest",
      }],
      ["Pricing", {
        anchor: "starter-kit",
        heading: "Prefer to own your CRM?",
        intro: "The Contractor CRM Starter Kit is the CRM behind every Evergreen system as a downloadable folder you set up and keep for life.",
        columns: 2,
        background: "white",
        plans: [
          { name: "CRM Starter Kit", description: "The downloadable folder. Set it up yourself with the beginner guide.", price: "$99", period: "one-time", note: "Lifetime use. Single-business license.", features: "Quotes, invoices and payments\nPipeline, booking forms and scheduler\nAutomated follow-up emails\nStep-by-step setup guide\nCLAUDE.md so AI can keep building it with you", ctaLabel: "Get the Starter Kit", ctaHref: `${APP}/#crm-options`, highlight: "no", badge: "" },
          { name: "Starter Kit + Setup Call", description: "Everything in the Kit, plus a 60-minute call to get it running.", price: "$199", period: "one-time", note: "Lifetime use. Single-business license.", features: "Everything in the Starter Kit\n60-minute one-on-one setup call\nYour backend, hosting and first customer record", ctaLabel: "Get the Kit + call", ctaHref: `${APP}/#crm-options`, highlight: "yes", badge: "Most help" },
        ],
      }],
      ["FAQ", {
        heading: "Questions",
        intro: "",
        background: "cream",
        items: [
          { question: "Can I buy just one tool?", answer: "Yes. The CRM, Rank Tracker, SEO Audit and Page Builder are each $29/month, or $240 a year. The bundle puts them together for $59/month." },
          { question: "What does the AI employees feature need?", answer: "AI employees are included with the CRM. They run on your own Claude API key, so you pay Anthropic directly for what you use and we never mark it up." },
          { question: "How does Page Builder pricing work?", answer: "It is priced per client site. Each site is $29/month or $240/year, and the bundle includes one site. You can add as many extra sites as you need." },
          { question: "What is the difference between the CRM subscription and the Starter Kit?", answer: "Same CRM, different responsibility. The subscription is hosted and updated for you. The Starter Kit is a one-time purchase you host yourself, and you keep it for life." },
          { question: "Can I try before I buy?", answer: "Yes. The free scan checks your Google Maps ranking for a keyword with no account needed." },
        ],
      }],
      ["CTABanner", {
        heading: "See where you rank today",
        text: "Run the free Google Maps scan. It takes about a minute.",
        buttonLabel: "Check my Google Maps ranking",
        buttonHref: `${APP}/#quick-scan`,
        style: "walnut",
      }],
      ["Footer", {
        columns: [
          { title: "Tools", links: [{ label: "Pricing", href: "#pricing" }, { label: "Bundle", href: "#bundle" }, { label: "CRM Starter Kit", href: "#starter-kit" }] },
          { title: "Account", links: [{ label: "Sign in", href: `${APP}/login` }, { label: "Free scan", href: `${APP}/#quick-scan` }] },
        ],
        locationsHeading: "",
      }],
    ],
  },
};

fs.mkdirSync("content/pages", { recursive: true });
for (const [slug, p] of Object.entries(pages)) {
  const file = path.join("content/pages", `${slug}.json`);
  if (fs.existsSync(file) && !force) { console.log("skip (exists)", file); continue; }
  const data = { root: { props: { title: p.title, description: p.description, ogImage: "" } }, content: p.blocks.map(block), zones: {} };
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
  console.log("wrote", file);
}
