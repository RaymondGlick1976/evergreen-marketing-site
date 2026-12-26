# Page blocks reference

This file tells you (or Claude) everything needed to **write a new page as JSON from a prompt**. Pages live in `content/pages/<slug>.json`; the file name is the URL (`home.json` = `/`, `kitchen-remodeling.json` = `/kitchen-remodeling/`).

This repo is a template. Business details, colors, fonts, services and locations live in `content/site.json` (see "Site settings" below); pages only hold content. Read `content/site.json` first so copy you write matches the business. Testimonial defaults are marked `SAMPLE` and must be replaced with real reviews. Never invent phone numbers, prices or reviews.

## File format

```json
{
  "root": { "props": { "title": "Page title | Your Business Name", "description": "About 155 characters for Google.", "ogImage": "" } },
  "content": [
    { "type": "Hero", "props": { "id": "Hero-1", "headline": "..." } },
    { "type": "Footer", "props": { "id": "Footer-1" } }
  ],
  "zones": {}
}
```

## Rules for generating a page

1. `type` must be exactly one of: `Hero`, `Services`, `BeforeAfter`, `Gallery`, `Testimonials`, `ProcessSteps`, `FAQ`, `CTABanner`, `QuoteForm`, `Footer`, `MapSection`.
2. Every block needs a unique `props.id`, formatted `<Type>-<n>` (e.g. `FAQ-2`).
3. Only include props you want to change. Omitted props are **not** filled from defaults when a page is rendered, so for a complete block either include every prop or start from the defaults (see "Fastest way" below).
3b. Many blocks have fields marked "blank = from Site Settings" (Footer, CTABanner, QuoteForm, MapSection phone/email/address/hours/name, Footer locations and socials). Leave those props out or empty and the value comes from `content/site.json`. Prefer this over repeating business details in every block. `Services` has `source`: `"settings"` shows the services list from Site Settings, `"custom"` uses its own `items`. If a page's `Footer` omits `locationsHeading` it defaults to "Areas we serve"; set it to `""` to hide the locations list.
4. `select` / `radio` props must use one of the listed values exactly. Numbers are numbers, not strings.
5. Array props (`items`, `steps`, `images`, ...) are arrays of objects with the sub-fields shown as `prop[].field`. Footer `columns[].links[]` is an array inside an array.
6. Images are URLs: `/images/name.jpg` (file in `public/images/`) or a full `https://` URL. The `/images/*.svg` files are placeholders.
7. Internal links: `/page-slug/` (with trailing slash) or `#anchor`. Section anchors: Services `#services`, BeforeAfter `#before-after`, Gallery `#gallery`, Testimonials `#testimonials`, ProcessSteps `#process`, FAQ `#faq`, QuoteForm `#quote`, MapSection `#map`.
8. Always set `root.props.title` (30-60 characters, include the town/state) and `root.props.description` (120-160 characters), unique per page. Also set `root.props.localBusinessSchema` to `"yes"` for service/landing pages, and `root.props.noindex` to `"yes"` only for pages Google should not list (the `thank-you` page is noindex automatically). Omitted root SEO props mean: no canonical override, indexable, LocalBusiness schema on (set `localBusinessSchema` to `"no"` to turn it off). Site-wide business details for the schema and sitemap URL live in `lib/site.ts`.
9. A typical page order: Hero, content blocks, CTABanner, QuoteForm, Footer. Use at most one Hero, one QuoteForm and one Footer per page (the form uses the anchor `#quote` and a Netlify form name).
10. Never invent customer reviews, prices, license numbers or warranty terms. Use clearly marked placeholders instead.
11. After writing a page run `npm run validate` (checks types, ids, option values and unknown props), then `npm run build`.

### Fastest way to generate a full block

`scripts/seed-pages.ts` builds blocks from each block's `defaultProps`. To add a page, add an entry to its `pages` object with the blocks and per-block overrides, then run `npm run seed` (it skips existing files; `--force` overwrites). Alternatively write the JSON by hand and include all props you care about.

## Site settings (`content/site.json`)

One file per site, edited in the editor at `/admin/settings` (Business, Colors, Fonts, Services, Locations tabs) or directly:

```json
{
  "business": { "name": "", "tagline": "", "phone": "", "email": "", "street": "", "city": "", "state": "", "postalCode": "", "hours": "", "serviceArea": "", "areaServed": ["Region one"], "url": "https://example.com", "social": [{ "label": "Facebook", "href": "https://..." }] },
  "theme": { "scheme": "navy-gold", "colors": { "primary": "#1f3a5f", "accent": "#c9a227", "background": "#fbfcfe", "text": "#14202e", "surface": "#eef2f7", "dark": "#14263d" }, "headingFont": "playfair", "bodyFont": "inter", "corners": "soft" },
  "services": [{ "title": "", "description": "", "icon": "hammer", "href": "" }],
  "locations": "Town one\nTown two | /town-two/"
}
```

- `theme.colors` are the colors actually used. When picking a preset, copy all six colors from the table below. Use `"scheme": "custom"` for hand-picked colors. `corners` is `sharp`, `soft` or `round`. Icon names for services: hammer, paintbrush, door-open, ruler, sparkles, layers, wrench, home, shield-check, star.
- `locations` is one town per line, optional link as `Name | /url/`.
- Leave `phone`/`email` empty rather than inventing them.

<!-- BEGIN:THEME (generated by `npm run docs:blocks`, do not edit by hand) -->

Color schemes (`theme.scheme` id: name, then `colors` primary / accent / background / text / surface / dark):

- `walnut-forest`: Walnut & Forest (#7a4a21, #2f5d50, #fcfaf6, #2b2118, #f3ece0, #2b2118)
- `navy-gold`: Navy & Gold (#1f3a5f, #c9a227, #fbfcfe, #14202e, #eef2f7, #14263d)
- `classic-blue`: Classic Blue (#1d4ed8, #0f766e, #ffffff, #0f172a, #eff6ff, #0f1b3d)
- `charcoal-orange`: Charcoal & Orange (#e0641b, #334155, #ffffff, #1c1917, #f5f5f4, #1c1917)
- `sage-cream`: Sage & Cream (#4d6b57, #b4793a, #fbfaf5, #25302a, #eef0e6, #26332b)
- `barn-red`: Barn Red (#9b2c2c, #44403c, #fffaf7, #2a1d1a, #f6ebe4, #2a1d1a)
- `slate-teal`: Slate & Teal (#0f766e, #475569, #fafcfc, #0f1f26, #e8f1f2, #12262c)
- `black-gold`: Black & Gold (#b8892b, #1c1c1c, #fffdf8, #1a1a1a, #f4efe3, #151515)
- `forest-green`: Forest Green (#2f6b3f, #8a5a2b, #fbfdf9, #1b2a1f, #eaf3e6, #16281b)
- `burgundy-blush`: Burgundy & Blush (#7b2d45, #b5838d, #fffafb, #2b1a20, #f8e9ed, #2b1420)
- `ocean`: Ocean (#0369a1, #f59e0b, #fbfeff, #0c2233, #e6f3fa, #0b2a3f)
- `copper-stone`: Copper & Stone (#b4572c, #3f6c6a, #fbf9f6, #2a2320, #efe9e1, #2e2724)
- `modern-mono`: Modern Mono (#111827, #2563eb, #ffffff, #111827, #f3f4f6, #0b0f19)
- `harvest`: Harvest (#c2410c, #4d7c0f, #fffbf5, #2b1d10, #faefdc, #2b1d10)
- `lavender-studio`: Lavender Studio (#6d4aa6, #d97706, #fcfbff, #231a33, #f0ebf9, #211734)
- `rose-gray`: Soft Gray & Rose (#be4a5a, #64748b, #fcfcfd, #1f2430, #f1f2f5, #1f2430)

Heading fonts (`theme.headingFont`): `georgia`, `playfair`, `merriweather`, `lora`, `baskerville`, `cormorant`, `dm-serif`, `fraunces`, `roboto-slab`, `montserrat`, `poppins`, `raleway`, `oswald`, `bebas`

Body fonts (`theme.bodyFont`): `system`, `inter`, `open-sans`, `lato`, `roboto`, `source-sans`, `nunito`, `work-sans`, `dm-sans`, `mulish`

<!-- END:THEME -->

## Blog posts (`content/posts/<slug>.json`)

A post is Puck data like a page and is published at `/blog/<slug>/`. Posts use the same blocks as pages, plus **ArticleText** (rich text) for the writing. The post header (title, author, date, featured image) is added automatically from the root props, so do not add a Hero for the title.

```json
{
  "root": { "props": { "title": "Post title", "description": "About 155 characters for Google.", "excerpt": "Short summary shown on the blog list.", "date": "2026-12-01", "author": "Jane Smith", "featuredImage": "/images/uploads/photo.jpg", "ogImage": "", "noindex": "no" } },
  "content": [
    { "type": "ArticleText", "props": { "id": "ArticleText-1", "background": "white", "content": "<h2>Heading</h2><p>Paragraph with <strong>bold</strong> and a <a href=\"/\">link</a>.</p><ul><li>Item</li></ul>" } },
    { "type": "CTABanner", "props": { "id": "CTABanner-1" } },
    { "type": "Footer", "props": { "id": "Footer-1", "columns": [], "socials": [] } }
  ],
  "zones": {}
}
```

- `ArticleText.content` is HTML: `h2`, `h3`, `p`, `ul`, `ol`, `li`, `a`, `strong`, `em`, `blockquote`.
- `date` is `YYYY-MM-DD`. The blog list shows newest first.
- To list posts, add a **BlogList** block to a page. The usual blog index is a normal page named `blog` (`content/pages/blog.json`, served at `/blog/`) with a Hero or heading, a BlogList, and a Footer.
- Posts are added to the sitemap and get BlogPosting structured data automatically.

## Blocks

<!-- BEGIN:FIELDS (generated by `npm run docs:blocks`, do not edit by hand) -->

### Hero

Full-width opening banner with background image, headline, two buttons and trust badges. Use once, first on the page.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `eyebrow` | string | Eyebrow (small text above headline) | "Your trusted local pro" |
| `headline` | string (long text) | Headline | "Quality work you can count on" |
| `subheadline` | string (long text) | Subheadline | "A short sentence about what you do, who you do it for, and where. ... |
| `checklist` | array | Checklist under the buttons (none = hide) |  |
| `checklist[].title` | string | Title |  |
| `checklist[].text` | string (long text) | What it includes |  |
| `primaryCtaLabel` | string | Primary button label (blank = hide) | "Get a Free Quote" |
| `primaryCtaHref` | string | Primary button link | "#quote" |
| `secondaryCtaLabel` | string | Secondary button label (blank = hide) | "See Our Work" |
| `secondaryCtaHref` | string | Secondary button link | "#gallery" |
| `backgroundImage` | string (image URL) | Background image | "/images/hero.svg" |
| `overlay` | select: "light" / "medium" / "dark" | Image darkness | "medium" |
| `align` | radio: "left" / "center" | Text alignment | "left" |
| `sideImage` | string (image URL) | Side graphic (shown beside the text; blank = none) | "" |
| `sideImageAlt` | string | Side graphic description (for screen readers and Google) | "" |
| `floatImage` | string (image URL) | Small overlapping graphic (blank = none) | "" |
| `floatImageAlt` | string | Small graphic description | "" |
| `graphicsCaption` | string | Small note under the graphics (blank = hide) | "" |
| `layout` | radio: "graphic" / "split" | Side graphic layout | "graphic" |
| `frontImage` | string (image URL) | Split screen: large graphic on top of the photo, such as a laptop (blank = none) | "" |
| `frontImageAlt` | string | Large graphic description | "" |
| `blend` | radio: "on" / "off" | Split screen: fade the photo into the text side | "off" |
| `tone` | radio: "dark" / "light" | Color style (when there is no background image) | "dark" |
| `badges` | array | Trust badges |  |
| `badges[].text` | string | Text | "Free in-home estimate" |

### Services

Grid of service cards with icon, description and optional link. Good for the home page and category pages. Anchor: `#services`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Our services" |
| `intro` | string (long text) | Intro text | "" |
| `columns` | radio: 2 / 3 / 4 | Columns | 3 |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `source` | radio: "settings" / "custom" | Where do the services come from? | "settings" |
| `image` | string (image URL) | Graphic above the cards (blank = none) | "" |
| `imageAlt` | string | Graphic description (for screen readers and Google) | "" |
| `imageCaption` | string | Small note under the graphic (blank = hide) | "" |
| `items` | array | Services |  |
| `items[].title` | string | Title |  |
| `items[].description` | string (long text) | Description |  |
| `items[].icon` | select: "hammer" / "paintbrush" / "door-open" / "ruler" / "sparkles" / "layers" / "wrench" / "home" / "shield-check" / "star" | Icon |  |
| `items[].linkLabel` | string | Link label (blank = no link) |  |
| `items[].linkHref` | string | Link URL |  |

### BeforeAfter (Before / After Slider)

Draggable before/after image slider(s). Use real project photos; one or two pairs per block. Anchor: `#before-after`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "See the difference" |
| `intro` | string (long text) | Intro text | "Drag the slider to compare before and after." |
| `columns` | radio: 1 / 2 | Columns | 1 |
| `aspect` | select: "16/9" / "3/2" / "4/3" | Image shape | "16/9" |
| `initialPosition` | number (0-100) | Starting slider position (0-100) | 50 |
| `background` | select: "white" / "cream" / "dark" | Section background | "cream" |
| `pairs` | array | Before / after pairs |  |
| `pairs[].beforeImage` | string (image URL) | Before image | "/images/before.svg" |
| `pairs[].afterImage` | string (image URL) | After image | "/images/after.svg" |
| `pairs[].beforeLabel` | string | Before label | "Before" |
| `pairs[].afterLabel` | string | After label | "After" |
| `pairs[].caption` | string | Caption | "Describe this project" |

### Gallery

Photo grid with click-to-enlarge lightbox for completed projects. Anchor: `#gallery`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Recent projects" |
| `intro` | string (long text) | Intro text | "A few of our recent projects. Tap any photo to enlarge." |
| `columns` | radio: 2 / 3 / 4 | Columns | 3 |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `images` | array | Images |  |
| `images[].src` | string (image URL) | Image | "/images/gallery-1.svg" |
| `images[].alt` | string | Alt text (describe the photo) | "Describe this photo" |
| `images[].caption` | string | Caption (optional) | "" |

### Testimonials

Customer review cards with star ratings. Only use real reviews. Anchor: `#testimonials`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "What homeowners say" |
| `intro` | string (long text) | Intro text | "" |
| `columns` | radio: 1 / 2 / 3 | Columns | 3 |
| `background` | select: "white" / "cream" / "dark" | Section background | "cream" |
| `items` | array | Testimonials |  |
| `items[].quote` | string (long text) | Quote | "SAMPLE: Replace this with a real review. Describe the result and t... |
| `items[].name` | string | Name | "Sample Customer" |
| `items[].location` | string | Town / location | "City, ST" |
| `items[].rating` | number (1-5) | Stars (1-5) | 5 |

### ProcessSteps (Process Steps)

Numbered steps explaining how the work happens, horizontal or vertical. Anchor: `#process`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "How it works" |
| `intro` | string (long text) | Intro text | "A simple, predictable process from first call to final walkthrough." |
| `layout` | radio: "horizontal" / "vertical" | Layout | "horizontal" |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `steps` | array | Steps |  |
| `steps[].title` | string | Title | "Free estimate" |
| `steps[].description` | string (long text) | Description | "We talk through what you need, look at the project and answer your... |
| `steps[].duration` | string | Timing (optional, e.g. Day 1) | "Day 1" |

### FAQ

Accordion of questions and answers. Emits FAQPage structured data for SEO when addSchema is "yes". Anchor: `#faq`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Frequently asked questions" |
| `intro` | string (long text) | Intro text | "" |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `addSchema` | radio: "yes" / "no" | Add FAQ structured data (SEO) | "yes" |
| `items` | array | Questions |  |
| `items[].question` | string | Question | "What services do you offer?" |
| `items[].answer` | string (long text) | Answer | "Replace this with a short, clear answer. Real questions your custo... |

### CTABanner (CTA Banner)

Slim colored banner with one or two buttons and a phone number. Drop between sections to push toward the quote form.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Ready to get started?" |
| `text` | string (long text) | Supporting text | "Get a free, no-pressure estimate and a clear written price." |
| `buttonLabel` | string | Button label | "Request My Free Quote" |
| `buttonHref` | string | Button link | "#quote" |
| `secondaryLabel` | string | Secondary button label (blank = hide) | "" |
| `secondaryHref` | string | Secondary button link | "" |
| `phone` | string | Phone number (blank = use Site Settings) | "" |
| `style` | select: "walnut" / "forest" / "light" | Color | "walnut" |

### QuoteForm (Quote Form)

Netlify Forms quote request (name, phone, email, town, service, timeline, message) with side reassurance points. Anchor id is #quote. Anchor: `#quote`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Get your free quote" |
| `intro` | string (long text) | Intro text | "Tell us a little about your project. We usually reply within one b... |
| `background` | select: "white" / "cream" / "dark" | Section background | "cream" |
| `formName` | string | Netlify form name (no spaces) | "quote-request" |
| `successUrl` | string | Thank-you page URL | "/thank-you/" |
| `submitLabel` | string | Submit button label | "Send My Quote Request" |
| `serviceOptions` | array | Service dropdown options (none = use Site Settings services) |  |
| `serviceOptions[].label` | string | Option |  |
| `askTimeline` | radio: "yes" / "no" | Ask about timeline | "yes" |
| `privacyNote` | string | Small print under button | "We will only use your details to respond to your request." |
| `sidePoints` | array | Reassurance points (beside form) |  |
| `sidePoints[].text` | string | Text | "Free, no-pressure estimate" |
| `phone` | string | Phone (blank = use Site Settings) | "" |
| `email` | string | Email (blank = use Site Settings) | "" |

### Footer

Business details, link columns, social links and copyright. Use once, last on the page.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `businessName` | string | Business name (blank = from Site Settings) | "" |
| `tagline` | string (long text) | Tagline (blank = from Site Settings) | "" |
| `phone` | string | Phone (blank = from Site Settings) | "" |
| `email` | string | Email (blank = from Site Settings) | "" |
| `address` | string | Address (blank = from Site Settings) | "" |
| `serviceArea` | string (long text) | Service area (blank = from Site Settings) | "" |
| `hours` | string | Hours (blank = from Site Settings) | "" |
| `columns` | array | Link columns |  |
| `columns[].title` | string | Column title | "Company" |
| `columns[].links` | array | Links |  |
| `columns[].links[].label` | string | Label | "Home" |
| `columns[].links[].href` | string | URL | "/" |
| `socials` | array | Social links (none = from Site Settings) |  |
| `socials[].label` | string | Label |  |
| `socials[].href` | string | URL |  |
| `locationsHeading` | string | Locations heading (blank = hide list) | "Areas we serve" |
| `locations` | string (long text) | Locations, one per line (blank = from Site Settings) | "" |
| `copyright` | string | Copyright line (blank = auto year + name) | "" |

### MapSection (Map)

Google Map embed (no API key) with optional details panel: name, address, phone, hours and a directions button. Set `query` to an address/town, or paste a Google "Embed a map" URL in `embedUrl` to show a Business Profile pin. Reusable for any business. Anchor: `#map`.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Where we work" |
| `intro` | string (long text) | Intro text | "" |
| `query` | string | Address or town to show (blank = from Site Settings) | "" |
| `embedUrl` | string | Google embed URL (optional, overrides the above) | "" |
| `zoom` | number (3-20) | Zoom (3 = region, 12 = town, 16 = street) | 10 |
| `mapType` | radio: "roadmap" / "satellite" | Map style | "roadmap" |
| `height` | select: "short" / "medium" / "tall" | Map height | "medium" |
| `layout` | radio: "full" / "side" | Layout | "side" |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `businessName` | string | Business name (blank = from Site Settings) | "" |
| `address` | string | Address to display (blank = from Site Settings) | "" |
| `phone` | string | Phone (blank = from Site Settings) | "" |
| `hours` | string | Hours (blank = from Site Settings) | "" |
| `directionsLabel` | string | Directions button label (blank = hide) | "Get directions" |

### ArticleText (Article text)



| Prop | Type | Editor label | Default |
|---|---|---|---|
| `content` | richtext | Text (headings, lists, links, bold) | "<h2>A heading for this section</h2><p>Start writing here. Use the ... |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `image` | string (image URL) | Graphic above the text (blank = none) | "" |
| `imageAlt` | string | Graphic description (for screen readers and Google) | "" |
| `imageCaption` | string | Small note under the graphic (blank = hide) | "" |

### BlogList (Blog posts list)



| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Latest from our blog" |
| `intro` | string (long text) | Intro text | "" |
| `columns` | radio: 1 / 2 / 3 | Columns | 3 |
| `limit` | number (0-undefined) | How many posts to show (0 = all) | 0 |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |

### Pricing



| Prop | Type | Editor label | Default |
|---|---|---|---|
| `anchor` | string | Anchor id for links (no spaces, e.g. pricing) | "pricing" |
| `heading` | string | Heading | "Simple pricing" |
| `intro` | string (long text) | Intro text | "" |
| `columns` | radio: 1 / 2 / 3 / 4 | Columns | 3 |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `image` | string (image URL) | Graphic above the plans (blank = none) | "" |
| `imageAlt` | string | Graphic description (for screen readers and Google) | "" |
| `imageCaption` | string | Small note under the graphic (blank = hide) | "" |
| `plans` | array | Plans |  |
| `plans[].name` | string | Plan name | "Starter" |
| `plans[].description` | string (long text) | Short description | "Everything you need to begin." |
| `plans[].price` | string | Price (e.g. $29) | "$29" |
| `plans[].period` | string | Price period (e.g. /month, one-time) | "/month" |
| `plans[].note` | string | Note under price (e.g. or $240/year) | "or $240/year" |
| `plans[].features` | string (long text) | Features (one per line) | "First feature\nSecond feature\nThird feature" |
| `plans[].ctaLabel` | string | Button label | "Get started" |
| `plans[].ctaHref` | string | Button link | "#" |
| `plans[].highlight` | radio: "no" / "yes" | Highlight this plan | "no" |
| `plans[].badge` | string | Badge (e.g. Best value) | "" |

### SetupWizard (Starter Kit setup wizard)

Starter Kit setup: sign-up steps for each account beside its boxes, then a button that writes the Claude Code prompt (lib/setup-prompt.ts). Made for /starter-kit-setup/.

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "Set up your accounts" |
| `intro` | string (long text) | Intro text | "" |
| `background` | select: "white" / "cream" / "dark" | Section background | "cream" |
| `accounts` | array | Accounts |  |
| `accounts[].key` | select: "claude" / "github" / "supabase" / "netlify" / "resend" | Which boxes to show beside it |  |
| `accounts[].name` | string | Name |  |
| `accounts[].purpose` | string | What it does |  |
| `accounts[].cost` | string | Cost label |  |
| `accounts[].url` | string | Sign-up link |  |
| `accounts[].linkLabel` | string | Sign-up button text |  |
| `accounts[].steps` | string (long text) | Steps (one per line) |  |
| `promptHeading` | string | Prompt section heading | "Create your prompt" |
| `promptIntro` | string (long text) | Prompt section intro | "" |
| `afterSteps` | string (long text) | What to do with the prompt (one step per line) | "" |

### AuditHero (Free audit top (with form))



| Prop | Type | Editor label | Default |
|---|---|---|---|
| `headline` | string (long text) | Headline (match it to the ad) | "Get More Customers From Google" |
| `subheadline` | string (long text) | Subheadline | "See what is holding your business back, free." |
| `bullets` | array | Points beside the form |  |
| `bullets[].text` | string | Text | "Free audit" |
| `formHeading` | string | Form heading | "Get your free audit" |
| `submitLabel` | string | Button label | "Get my free audit" |
| `consentLabel` | string (long text) | Marketing box wording (blank = no box) | "Also send me tips and offers. Unsubscribe anytime." |
| `privacyNote` | string | Small print under button | "One free audit per business." |
| `successUrl` | string | Thank-you page URL | "/free-audit-thank-you/" |

### CheckLists (Checklists side by side)



| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "What we check" |
| `intro` | string (long text) | Intro text | "" |
| `background` | select: "white" / "cream" / "dark" | Section background | "white" |
| `groups` | array | Lists |  |
| `groups[].title` | string | Title | "Your website" |
| `groups[].icon` | select: "hammer" / "paintbrush" / "door-open" / "ruler" / "sparkles" / "layers" / "wrench" / "home" / "shield-check" / "star" | Icon | "home" |
| `groups[].items` | string (long text) | Items, one per line | "First item\nSecond item" |
| `note` | string (long text) | Note under the lists (blank = hide) | "" |

### SampleReport (Sample report (pages and a PDF link))



| Prop | Type | Editor label | Default |
|---|---|---|---|
| `heading` | string | Heading | "See a sample" |
| `intro` | string (long text) | Intro text | "" |
| `background` | select: "white" / "cream" / "dark" | Section background | "cream" |
| `pages` | array | Page pictures (tall, letter shape) |  |
| `pages[].image` | string (image URL) | Picture |  |
| `pages[].alt` | string | Picture description |  |
| `pages[].caption` | string | Caption |  |
| `buttonLabel` | string | Button label | "Open the full sample (PDF)" |
| `buttonHref` | string | PDF address | "" |
| `note` | string | Small note (blank = hide) | "" |

### Page settings (`root.props`)

| Prop | Type | Editor label | Default |
|---|---|---|---|
| `title` | string | Page title (browser tab + Google) | "New page" |
| `description` | string (long text) | Meta description (about 155 characters) | "" |
| `ogImage` | string | Social share image URL (optional) | "" |
| `canonicalUrl` | string | Canonical URL (blank = this page's own URL) | "" |
| `noindex` | radio: "no" / "yes" | Hide from Google (noindex) | "no" |
| `localBusinessSchema` | radio: "yes" / "no" | Add business structured data (LocalBusiness) | "yes" |

<!-- END:FIELDS -->

## Example: a local service page

```json
{
  "root": { "props": { "title": "Kitchen Remodeling in Springfield, MA | Your Business Name", "description": "Kitchen remodeling for Springfield, MA homeowners. Clear pricing and a free estimate from Your Business Name.", "ogImage": "" } },
  "content": [
    { "type": "Hero", "props": { "id": "Hero-1", "eyebrow": "Kitchen Remodeling in Springfield, MA", "headline": "Kitchen remodeling for Springfield homes", "subheadline": "A short sentence about what makes you the right choice.", "primaryCtaLabel": "Get a Free Quote", "primaryCtaHref": "#quote", "secondaryCtaLabel": "", "secondaryCtaHref": "", "backgroundImage": "/images/hero.svg", "overlay": "medium", "align": "left", "badges": [{ "text": "Free in-home estimate" }] } },
    { "type": "FAQ", "props": { "id": "FAQ-1", "heading": "Remodeling questions in Springfield", "intro": "", "background": "cream", "addSchema": "yes", "items": [{ "question": "Do you serve Springfield?", "answer": "Yes. Replace this with a real answer." }] } },
    { "type": "QuoteForm", "props": { "id": "QuoteForm-1" } },
    { "type": "Footer", "props": { "id": "Footer-1" } }
  ],
  "zones": {}
}
```

(The `QuoteForm` and `Footer` above omit props, which would render blank. In real pages copy the defaults from the tables above or use the seed script.)

## Keeping this file current

After adding or changing a block or field, run `npm run docs:blocks` to refresh the tables. Edit the prose above by hand.
