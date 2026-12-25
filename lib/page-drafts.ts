// Turns a client's portal answers into the first draft of a page, as Puck blocks. Uses only what they told us:
// a section with nothing behind it is left out, and gaps in a blog post are marked with WRITE_HERE.
import { mergeSite, type SiteSettings } from "../builder/lib/site-types.ts";
import { DEFAULT_THEME, SCHEMES } from "../builder/lib/themes.ts";
import { answerText, DAYS, type Answer, type DayHours, type FileRef, type Item, type ListKey, type PortalData } from "./portal-fields.ts";

export const PAGE_KINDS = ["home", "service", "post", "page"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];
type Block = { type: string; props: Record<string, unknown> };
export type PageData = { root: { props: Record<string, string> }; content: Block[] };
export type PageInfo = { id: string; kind: PageKind; title: string; slug: string; updatedAt: string; /** How many parts of a draft are still blank. */ toWrite: number;
  /** Its file on the client's website: the version last loaded or published, and the save that matched it. */ live?: { path: string; sha: string; at: string } };
export type SavedPage = PageInfo & { data: PageData };

/** One page for each service and blog topic, so its id says which one it belongs to. */
export const PAGE_ID = /^(?:home|service-[\w-]{1,80}|post-[\w-]{1,80}|page-[\w-]{1,80})$/;
export const pageId = (kind: PageKind, item = "") => (kind === "home" ? "home" : `${kind}-${item}`);

/** The blocks the editor has. A test checks this against builder/puck/blocks. */
export const BLOCKS = ["ArticleText", "BeforeAfter", "BlogList", "BookingEmbed", "CTABanner", "FAQ", "Footer", "Gallery", "Hero", "LandingHero", "MapSection", "ProcessSteps", "ProductSeries", "QuoteForm", "Services", "Testimonials", "TrustBar"];

const LIVE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Addresses the site template keeps for itself. */
const RESERVED = ["home", "settings", "admin", "api"];
/** Where a page is kept in the client's website, or null if it can't have that address. */
export const sitePath = (kind: PageKind, slug: string) =>
  kind === "home" ? "content/pages/home.json" : !LIVE_SLUG.test(slug) || (kind !== "post" && RESERVED.includes(slug)) ? null : `content/${kind === "post" ? "posts" : "pages"}/${slug}.json`;
export const publicPath = (p: Pick<PageInfo, "kind" | "slug">) => (p.kind === "home" ? "/" : p.kind === "post" ? `/blog/${p.slug}/` : `/${p.slug}/`);
export type LivePage = { kind: PageKind; slug: string };
/** The pages and posts already on a website, from its file names. */
export const livePages = (paths: Iterable<string>): LivePage[] => [...paths].flatMap((p) => {
  const m = /^content\/(pages|posts)\/([a-z0-9-]+)\.json$/.exec(p);
  return m ? [{ kind: m[1] === "posts" ? "post" : m[2] === "home" ? "home" : "page", slug: m[2] } as LivePage] : [];
});
const mapText = <T,>(v: T, fn: (s: string) => string): T => (typeof v === "string" ? fn(v) : Array.isArray(v) ? v.map((x) => mapText(x, fn)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapText(x, fn)])) : v) as T;
/** The website's own pictures have short addresses that only work on that website, so the editor needs them in full. */
export const fullImages = <T,>(v: T, siteUrl: string): T => mapText(v, (s) => (s.startsWith("/images/") && /^https:\/\//.test(siteUrl) ? siteUrl.replace(/\/+$/, "") + s : s));
export const shortImages = <T,>(v: T, siteUrl: string): T => mapText(v, (s) => (/^https:\/\//.test(siteUrl) && s.startsWith(`${siteUrl.replace(/\/+$/, "")}/images/`) ? s.slice(siteUrl.replace(/\/+$/, "").length) : s));
/** Swaps whole-text values, such as picture addresses. */
export const swapText = <T,>(v: T, to: Map<string, string>): T => mapText(v, (s) => to.get(s) ?? s);

/** Hero styles to pick from. They only use settings every client website already has, so nothing needs updating there. */
export const HERO_STYLES = [
  { id: "faded", name: "Faded photo", about: "Large photo on the right that fades into the text", set: { layout: "split", blend: "on", tone: "light", align: "left" }, photo: "side" },
  { id: "framed", name: "Tilted frame", about: "Photo in a tilted frame on a dark background", set: { layout: "framed", blend: "off", tone: "dark", align: "left" }, photo: "side" },
  { id: "split", name: "Half and half", about: "Dark text side, photo side with a sharp edge", set: { layout: "split", blend: "off", tone: "dark", align: "left" }, photo: "side" },
  { id: "full", name: "Full photo", about: "Text in the middle, on top of a wide photo", set: { layout: "framed", blend: "off", tone: "dark", align: "center", overlay: "medium" }, photo: "background" },
  { id: "title", name: "Big title", about: "Large centered words and no photo", set: { layout: "text", blend: "off", tone: "light", align: "center" }, photo: "side" },
] as const;
export type HeroStyle = (typeof HERO_STYLES)[number];
/** The settings that turn a hero into a style. Its words, buttons and photo stay. */
export function heroSettings(style: HeroStyle, now: { sideImage?: string; backgroundImage?: string }): Record<string, string> {
  const photo = [now.sideImage, now.backgroundImage].find((s) => s && s !== "/images/hero.svg") ?? "";
  return { ...style.set, sideImage: style.photo === "side" ? photo : "", backgroundImage: style.photo === "background" ? photo : "" };
}
export const heroStyleOf = (p: Record<string, unknown>) => {
  const onPhoto = !!p.backgroundImage && !p.sideImage && p.layout !== "text";
  return HERO_STYLES.find((s) => (s.photo === "background") === onPhoto && s.set.layout === p.layout && (onPhoto || (s.set.tone === p.tone && (s.set.layout !== "split" || s.set.blend === (p.blend ?? "off")))))?.id;
};

export const WRITE_HERE = "[Write this part]";
export const toWrite = (data: unknown) => JSON.stringify(data).split(WRITE_HERE).length - 1;
export const slugify = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f'\u2019]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
export const imageUrl = (client: string, file: string) => `/client-portal-image/${client}/${file}`;

const lines = (s: string) => s.split("\n").map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim()).filter(Boolean);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const paragraphs = (s: string) => s.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join("");
const bullets = (s: string) => { const l = lines(s); return l.length ? `<ul>${l.map((x) => `<li><p>${esc(x)}</p></li>`).join("")}</ul>` : ""; };
/** Shortens to whole words. */
const shorten = (s: string, max: number) => {
  const flat = s.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:.-]+$/, "")}…`;
};
const matches = (a: string, b: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`; };
/** "Monday to Friday 8 AM to 5 PM, Saturday 9 AM to 1 PM". Closed days are left out. */
export function hoursText(v: Answer | undefined): string {
  const week = (v ?? {}) as Record<string, DayHours>;
  const groups: { from: string; to: string; text: string; last: number }[] = [];
  DAYS.forEach((d, i) => {
    const h = week[d];
    const text = h?.status === "24h" ? "open 24 hours" : h?.status === "open" && h.open && h.close ? `${clock(h.open)} to ${clock(h.close)}` : "";
    const g = groups.at(-1);
    if (!text) return;
    if (g && g.text === text && g.last === i - 1) Object.assign(g, { to: d, last: i });
    else groups.push({ from: d, to: d, text, last: i });
  });
  return groups.map((g) => `${g.from}${g.to === g.from ? "" : ` to ${g.to}`} ${g.text}`).join(", ");
}

const reader = (d: PortalData, client: string) => {
  const f = (key: string) => answerText(d.fields[key]);
  const list = (key: ListKey) => (d.lists[key] ?? []).filter((i) => answerText(i.name));
  const t = (i: Item, key: string) => answerText(i[key]);
  const pictures = (v: Answer | undefined) => ((Array.isArray(v) ? v : []) as FileRef[]).filter((x) => typeof x === "object" && x.type.startsWith("image/")).map((x) => ({ src: imageUrl(client, x.id), alt: x.note?.trim() || x.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), caption: "" }));
  const ticked = (key: string) => (Array.isArray(d.fields[key]) ? (d.fields[key] as string[]) : []);
  return { f, list, t, pictures, ticked };
};

/** The client's business details and colors, as the page blocks expect them. */
export function siteFrom(d: PortalData, client: string, name: string): SiteSettings {
  const { f, list, t, pictures } = reader(d, client);
  const colors = SCHEMES.find((s) => s.name === f("colorScheme")) ?? SCHEMES[0];
  const towns = list("towns").map((i) => t(i, "name"));
  return mergeSite({
    business: {
      name: f("businessName") || name, tagline: shorten(f("oneSentence"), 160), logo: pictures(d.fields.logoFiles)[0]?.src ?? "", phone: f("phone"), email: f("email"),
      // Google wants the address hidden when customers don't come to the business, so the website leaves it off too.
      street: f("serviceType") === "We go to them" ? "" : [f("street"), f("suite")].filter(Boolean).join(", "),
      city: f("city"), state: f("state"), postalCode: f("serviceType") === "We go to them" ? "" : f("zip"), hours: hoursText(d.fields.hours), areaServed: towns, url: f("website"),
      social: ["facebook", "instagram", "youtube", "tiktok", "linkedin", "pinterest", "nextdoor"].map((n) => ({ label: { youtube: "YouTube", tiktok: "TikTok", linkedin: "LinkedIn" }[n] ?? n[0].toUpperCase() + n.slice(1), href: f(`${n}Link`) })).filter((s) => /^https?:\/\//.test(s.href)),
    },
    theme: { ...DEFAULT_THEME, scheme: colors.id, colors: colors.colors },
    services: list("services").map((i) => ({ title: t(i, "name"), description: t(i, "shortDescription"), icon: "hammer", href: `/${slugify(t(i, "name"))}/` })),
    locations: towns.join("\n"),
  });
}

function parts(d: PortalData, client: string) {
  const r = reader(d, client);
  const { f, list, t, pictures, ticked } = r;
  let n = 0;
  const block = (type: string, props: Record<string, unknown>): Block => ({ type, props: { id: `${type}-draft-${++n}`, ...props } });
  const place = [f("city"), f("state")].filter(Boolean).join(", ");

  const action = f("mainAction");
  const booking = f("bookingLink");
  const primary = action === "Call us" && f("phone") ? { label: "Call {phone}", href: `tel:${f("phone").replace(/[^0-9+]/g, "")}` }
    : action === "Book an appointment" ? { label: "Book an appointment", href: /^https?:\/\//.test(booking) ? booking : "#quote" }
    : { label: "Ask for a quote", href: "#quote" };
  const button = { ...primary, label: f("buttonText") || primary.label };
  const reasons = list("reasons");

  const hero = (o: { eyebrow: string; headline: string; text: string; photo?: { src: string; alt: string }; work?: boolean }) => block("Hero", {
    eyebrow: o.eyebrow, headline: o.headline, subheadline: o.text, primaryCtaLabel: button.label, primaryCtaHref: button.href,
    secondaryCtaLabel: o.work ? "See our work" : "", secondaryCtaHref: o.work ? "#gallery" : "", sideImageAlt: o.photo?.alt ?? "", slides: [], overlay: "medium",
    ...heroSettings(HERO_STYLES.find((s) => s.name === f("heroStyle")) ?? HERO_STYLES[0], { sideImage: o.photo?.src }), badges: reasons.slice(0, 3).map((i) => ({ text: t(i, "name") })),
  });
  const trust = () => {
    const have = ticked("attributes");
    const rating = f("googleRating"), count = f("reviewCount"), years = f("years"), jobs = f("jobsDone");
    const items = [
      rating && { icon: "star", title: `${rating} on Google`, text: count ? `${count} reviews` : "" },
      jobs && { icon: "hammer", title: /^\d[\d,+]*$/.test(jobs) ? `${jobs} jobs finished` : jobs, text: /^\d[\d,+]*$/.test(jobs) ? "" : "Finished so far" },
      years && { icon: "award", title: /^\d+\+?$/.test(years) ? `${years} years in business` : years, text: "" },
      (have.includes("Licensed") || have.includes("Insured")) && { icon: "shield-check", title: [have.includes("Licensed") && "Licensed", have.includes("Insured") && "Insured"].filter(Boolean).join(" and ").replace("and Insured", "and insured"), text: "" },
      have.includes("Family-owned") && { icon: "home", title: "Family owned", text: "" },
      have.includes("Free estimates") && { icon: "dollar", title: "Free estimates", text: "" },
    ].filter((x) => !!x).slice(0, 4);
    return items.length >= 2 ? [block("TrustBar", { background: "primary", items })] : [];
  };
  const why = () => { const items = reasons.filter((i) => t(i, "detail")); return items.length ? [block("Services", { heading: "Why people choose us", intro: "", columns: items.length % 3 === 0 ? 3 : 2, background: "cream", source: "custom", items: items.map((i) => ({ title: t(i, "name"), description: t(i, "detail"), icon: "star", linkLabel: "", linkHref: "" })), photos: [] })] : []; };
  const steps = () => { const items = list("steps"); return items.length ? [block("ProcessSteps", { heading: "How it works", intro: "", layout: items.length > 4 ? "vertical" : "horizontal", background: "white", steps: items.map((i) => ({ title: t(i, "name"), description: t(i, "detail"), duration: "" })) })] : []; };
  const beforeAfter = (service = "") => {
    const pairs = list("projects").filter((i) => !service || matches(t(i, "service"), service)).flatMap((i) => { const [b, a] = [pictures(i.before)[0], pictures(i.after)[0]]; return a && b ? [{ beforeImage: b.src, afterImage: a.src, beforeLabel: "Before", afterLabel: "After", caption: [t(i, "name"), t(i, "town")].filter(Boolean).join(", ") }] : []; });
    return pairs.length ? [block("BeforeAfter", { heading: "Before and after", intro: "Drag the slider to compare.", columns: pairs.length > 1 ? 2 : 1, aspect: "4/3", initialPosition: 50, background: "cream", pairs: pairs.slice(0, 6) })] : [];
  };
  const gallery = (images: { src: string; alt: string; caption: string }[]) => (images.length ? [block("Gallery", { heading: "Our work", intro: "", columns: images.length === 1 ? 2 : images.length === 2 || images.length === 4 ? 2 : 3, background: "white", shape: "photo", images: images.slice(0, 12) })] : []);
  /** The block shows stars, so a review only goes on when we know how many it had. */
  const reviews = (service = "") => {
    const all = list("reviews").filter((i) => t(i, "quote") && t(i, "stars"));
    const own = all.filter((i) => matches(t(i, "service"), service));
    const items = (own.length ? own : all).slice(0, 6);
    return items.length ? [block("Testimonials", { heading: "What customers say", intro: "", columns: Math.min(3, items.length === 4 ? 2 : items.length), background: "cream", items: items.map((i) => ({ quote: t(i, "quote"), name: t(i, "name"), location: t(i, "town"), rating: Number(t(i, "stars")[0]) })) })] : [];
  };
  const faq = () => { const items = list("faqs").filter((i) => t(i, "answer")); return items.length ? [block("FAQ", { heading: "Common questions", intro: "", background: "white", addSchema: "yes", items: items.map((i) => ({ question: t(i, "name"), answer: t(i, "answer") })) })] : []; };
  const form = () => block("QuoteForm", {
    heading: action === "Book an appointment" ? "Book an appointment" : "Ask for a quote", intro: f("replyTime") ? `Tell us about your project. We usually reply: ${f("replyTime").toLowerCase()}.` : "Tell us about your project and we'll get back to you.",
    background: "cream", formName: "quote-request", successUrl: "/thank-you/", submitLabel: "Send my request", serviceOptions: [], askTimeline: "yes", privacyNote: "We only use your details to answer your request.", sidePoints: reasons.slice(0, 3).map((i) => ({ text: t(i, "name") })), phone: "", email: "", crmUrl: "", crmFormId: "",
  });
  const footer = () => block("Footer", {
    businessName: "", tagline: "", phone: "", email: "", address: "", serviceArea: "", hours: "",
    columns: [{ title: "Services", links: list("services").slice(0, 8).map((i) => ({ label: t(i, "name"), href: `/${slugify(t(i, "name"))}/` })) }, { title: "Company", links: [{ label: "Home", href: "/" }, { label: "Ask for a quote", href: "/#quote" }] }].filter((c) => c.links.length),
    socials: [], locationsHeading: "Areas we serve", locations: "", copyright: "",
  });
  const page = (name: string) => list("pages").find((i) => matches(t(i, "name"), name));
  return { ...r, block, place, button, hero, trust, why, steps, beforeAfter, gallery, reviews, faq, form, footer, page };
}

const root = (title: string, description: string): PageData["root"] => ({ props: { title: shorten(title, 60), description: shorten(description, 158), ogImage: "", canonicalUrl: "", noindex: "no", localBusinessSchema: "yes" } });

export function homeDraft(d: PortalData, client: string, name: string): PageData {
  const p = parts(d, client);
  const business = p.f("businessName") || name;
  const own = p.page("Home");
  const photos = [...p.pictures(own?.photos), ...p.pictures(d.fields.websiteImages)];
  const services = p.list("services");
  const headline = p.f("headline") || (own && p.t(own, "headline")) || [p.f("category") || (services[0] && p.t(services[0], "name")) || business, p.f("city") && `in ${p.f("city")}`].filter(Boolean).join(" ");
  const text = p.f("oneSentence") || shorten(p.f("description"), 220);
  return {
    root: root([business, [p.f("category"), p.place && `in ${p.place}`].filter(Boolean).join(" ")].filter(Boolean).join(" | "), p.f("oneSentence") || p.f("description")),
    content: [
      p.hero({ eyebrow: p.place, headline, text, photo: photos[0], work: photos.length > 1 }),
      ...p.trust(),
      ...(services.length ? [p.block("Services", { heading: "What we do", intro: "", columns: services.length === 2 || services.length === 4 ? 2 : 3, background: "white", source: "custom", items: services.map((i) => ({ title: p.t(i, "name"), description: p.t(i, "shortDescription") || shorten(p.t(i, "description"), 160), icon: "hammer", linkLabel: "Learn more", linkHref: `/${slugify(p.t(i, "name"))}/` })), photos: [] })] : []),
      ...p.why(), ...p.beforeAfter(), ...p.gallery(photos.slice(1)), ...p.steps(), ...p.reviews(), ...p.faq(),
      ...(p.f("offer") ? [p.block("CTABanner", { heading: "Current offer", text: p.f("offer"), buttonLabel: p.button.label, buttonHref: p.button.href, secondaryLabel: "", secondaryHref: "", phone: "", style: "forest" })] : []),
      p.form(), p.footer(),
    ],
  };
}

export function serviceDraft(d: PortalData, client: string, name: string, service: Item): PageData {
  const p = parts(d, client);
  const t = (key: string) => p.t(service, key);
  const own = p.page(t("name"));
  const photos = [...p.pictures(service.pictures), ...p.pictures(own?.photos)];
  const section = (heading: string, html: string) => (html ? `<h2>${esc(heading)}</h2>${html}` : "");
  const price = [t("price") && `<p>${esc(t("price"))}</p>`, paragraphs(t("priceNotes"))].join("");
  const body = [
    paragraphs(t("description") || t("shortDescription")) || `<p>${WRITE_HERE}</p>`,
    own ? paragraphs(p.t(own, "mustSay")) : "",
    section("The problem it solves", paragraphs(t("problem"))), section("Who it's right for", paragraphs(t("goodFor"))),
    section("What's included", bullets(t("included"))), section("What isn't included", bullets(t("notIncluded"))),
    section("Materials and options", paragraphs(t("materials"))), section("What it costs", price),
    section("How long it takes", paragraphs(t("timeline"))), section("Warranty", paragraphs(t("warranty"))),
  ].join("");
  const steps = lines(t("process"));
  return {
    root: root(`${t("name")}${p.place ? ` in ${p.place}` : ""} | ${p.f("businessName") || name}`, t("shortDescription") || t("description")),
    content: [
      p.hero({ eyebrow: p.f("businessName") || name, headline: (own && p.t(own, "headline")) || `${t("name")}${p.f("city") ? ` in ${p.f("city")}` : ""}`, text: t("shortDescription") || shorten(t("description"), 220), photo: photos[0], work: photos.length > 1 }),
      ...p.trust(),
      p.block("ArticleText", { content: body, background: "white" }),
      ...(steps.length > 1 ? [p.block("ProcessSteps", { heading: "How the job goes", intro: "", layout: "vertical", background: "cream", steps: steps.map((s) => ({ title: s, description: "", duration: "" })) })] : p.steps()),
      ...p.beforeAfter(t("name")), ...p.gallery(photos.slice(1)), ...p.reviews(t("name")), ...p.faq(), p.form(), p.footer(),
    ],
  };
}

export function postDraft(d: PortalData, client: string, name: string, topic: string, detail: string, today: string): PageData {
  const p = parts(d, client);
  const own = p.page(topic);
  const photo = p.pictures(own?.photos)[0];
  const gap = `<p>${WRITE_HERE}</p>`;
  const body = [paragraphs(detail) || gap, "<h2>The short answer</h2>", gap, "<h2>What it depends on</h2>", gap, "<h2>What we'd tell you to do next</h2>", gap].join("");
  return {
    root: { props: { title: topic, description: shorten(detail, 158), excerpt: shorten(detail, 180), date: today, author: p.f("owner") || p.f("businessName") || name, featuredImage: photo?.src ?? "", ogImage: "", noindex: "no" } },
    content: [
      p.block("ArticleText", { content: body, background: "white" }),
      p.block("CTABanner", { heading: "Have a question about your project?", text: "Tell us what you need and we'll help you work out the next step.", buttonLabel: "Ask for a quote", buttonHref: "/#quote", secondaryLabel: "", secondaryHref: "", phone: "", style: "forest" }),
      p.footer(),
    ],
  };
}

const TAGS = new Set(["p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "b", "em", "i", "u", "s", "a", "br", "hr", "blockquote", "code", "pre"]);
/** Keeps plain article formatting and turns anything else into text. The editor shows this as HTML, so it can't be trusted as sent. */
export function cleanHtml(html: string): string {
  return html.split(/(<[^<>]*>)/).map((part) => {
    const tag = /^<(\/?)([a-z][a-z0-9]*)((?:\s[^<>]*)?)\/?>$/i.exec(part);
    if (!tag) return part.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const name = tag[2].toLowerCase();
    if (!TAGS.has(name)) return "";
    if (tag[1]) return `</${name}>`;
    const href = name === "a" ? /\shref="((?:https?:\/\/|\/|#|tel:|mailto:)[^"]*)"/i.exec(tag[3])?.[1] : undefined;
    const align = /\sstyle="text-align:\s*(left|center|right|justify);?"/i.exec(tag[3])?.[1];
    return `<${name}${href ? ` href="${href}"` : ""}${align ? ` style="text-align: ${align.toLowerCase()}"` : ""}>`;
  }).join("");
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const cleanDeep = (v: unknown, key = ""): unknown => typeof v === "string" ? (key === "content" ? cleanHtml(v) : v) : Array.isArray(v) ? v.map((x) => cleanDeep(x)) : isRecord(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cleanDeep(x, k)])) : v;

/** Checks a page sent by the editor, or returns null if it isn't one. */
export function cleanPage(input: unknown): Pick<SavedPage, "kind" | "title" | "slug" | "data"> | null {
  if (!isRecord(input) || !isRecord(input.data) || !Array.isArray(input.data.content) || !isRecord(input.data.root)) return null;
  const kind = PAGE_KINDS.find((k) => k === input.kind);
  if (!kind || typeof input.title !== "string" || !input.title.trim()) return null;
  if (!input.data.content.every((b) => isRecord(b) && typeof b.type === "string" && isRecord(b.props))) return null;
  const title = input.title.trim().slice(0, 200);
  const props = isRecord(input.data.root.props) ? input.data.root.props : {};
  return { kind, title, slug: kind === "home" ? "home" : slugify(title) || "page", data: { root: { props: cleanDeep(props) as Record<string, string> }, content: cleanDeep(input.data.content) as Block[] } };
}
