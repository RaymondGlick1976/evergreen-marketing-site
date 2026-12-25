// The questions on /client-portal/ and the shape of the answers. One definition drives the form,
// the check on what gets saved, and the summary at /client-portal-admin/.
//
// The answers are the one source of business facts for every tool (Google profile, website, social, CRM).
// Services and towns are single lists shown on more than one tab, so a service on the website is
// always the same service that is on Google. Other tools read these keys: rename one only with care.

import type { ImageRule } from "./image-tools";

export type Field = {
  key: string;
  label: string;
  kind: "text" | "email" | "tel" | "url" | "date" | "long" | "choice" | "checks" | "hours" | "files";
  help?: string;
  placeholder?: string;
  options?: string[];
  /** Longest answer allowed. Shown as a counter on long boxes that set it. */
  max?: number;
  /** One answer per line, each up to this many characters. The form points out lines that are too long. */
  lineMax?: number;
  /** For files: an image folder. Pictures are converted or cut to size before they upload. */
  image?: ImageRule;
  maxFiles?: number;
};
type Heading = { id: string; title: string; intro?: string };
export type FieldSection = Heading & { fields: Field[]; list?: undefined };
export type ListSection = Heading & {
  list: ListKey;
  /** Used on the button: "Add a service". */
  item: string;
  /** The field that names each box. Shared by every tab that shows the list. */
  nameKey: string;
  fields: Field[];
  /** Offer the pages a site usually needs, plus one for each service and chosen town. */
  suggestPages?: boolean;
  /** Sample answers for the naming field, offered as buttons until they are used. */
  ideas?: string[];
};
export type Section = FieldSection | ListSection;
export type Tab = { id: string; label: string; intro: string; sections: Section[] };

export type ListKey = "services" | "towns" | "branches" | "reasons" | "steps" | "team" | "reviews" | "projects" | "faqs" | "competitors" | "otherSocial" | "facebookAds" | "googleAds" | "sitelinks" | "pages";
export type DayHours = { status: "" | "open" | "closed" | "24h"; open: string; close: string };
/** An uploaded file. The file itself is served by /client-portal-file/. */
export type FileRef = { id: string; name: string; type: string; size: number; /** What the picture shows. */ note?: string };
export type Answer = string | string[] | FileRef[] | Record<string, DayHours>;
export type Item = { id: string } & Record<string, string | string[] | FileRef[]>;
export type PortalData = { fields: Record<string, Answer>; lists: Partial<Record<ListKey, Item[]>> };

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const MAX_ITEMS = 60;
export const MAX_LONG = 5000;
export const MAX_SHORT = 300;
export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 15_000_000;
/** Uploads are sent in pieces this size, under the host's request limit. */
export const FILE_PART_BYTES = 4_000_000;
export const FILE_TYPES: Record<string, string> = { "image/jpeg": "JPG", "image/png": "PNG", "image/gif": "GIF", "image/webp": "WebP", "application/pdf": "PDF", "video/mp4": "MP4", "video/quicktime": "MOV" };
export const FILE_ID = /^[0-9a-f]{32}$/;
export const emptyData = (): PortalData => ({ fields: {}, lists: {} });

const text = (key: string, label: string, o: Partial<Field> = {}): Field => ({ key, label, kind: "text", ...o });
const long = (key: string, label: string, o: Partial<Field> = {}): Field => ({ key, label, kind: "long", ...o });
const choice = (key: string, label: string, options: string[], o: Partial<Field> = {}): Field => ({ key, label, kind: "choice", options, ...o });
const checks = (key: string, label: string, options: string[], o: Partial<Field> = {}): Field => ({ key, label, kind: "checks", options, ...o });
const url = (key: string, label: string, o: Partial<Field> = {}): Field => ({ key, label, kind: "url", ...o });

const files = (key: string, label: string, o: Partial<Field> = {}): Field => ({ key, label, kind: "files", ...o });

const WEB_IMAGE: ImageRule = { format: "webp", longest: 2400 };
const sized = (...sizes: [string, number, number][]): ImageRule => ({ format: "jpeg", sizes: sizes.map(([name, width, height]) => ({ name, width, height })) });

const ACCESS = ["Yes, you have access", "Not yet", "I don't know how", "I don't have this account"];
const serviceName = text("name", "Service name", { placeholder: "Kitchen cabinet refacing" });
const townName = text("name", "Town or area", { placeholder: "Springfield, MA" });

const GOOGLE: Tab = {
  id: "google",
  label: "Google Business Profile",
  intro: "Start here. Your name, address, phone, services and towns are used everywhere else, so you only type them once.",
  sections: [
    {
      id: "basics", title: "Business basics", intro: "Write your name, address and phone exactly as they should appear everywhere online.",
      fields: [
        text("businessName", "Business name", { help: "Your real name, as on your sign and paperwork. Leave out extra keywords and towns." }),
        text("legalName", "Legal name, if different"),
        { key: "phone", label: "Main phone", kind: "tel" },
        { key: "phone2", label: "Second phone", kind: "tel" },
        { key: "email", label: "Business email customers can use", kind: "email" },
        url("website", "Website address", { placeholder: "https://" }),
        text("opened", "When did the business open?", { placeholder: "April 2009" }),
        long("description", "Business description", { max: 750, help: "What you do, who for, and what makes you different. Leave out links, prices and sales." }),
      ],
    },
    {
      id: "contact", title: "Your main contact", intro: "The person we talk to. This is not shown to the public.",
      fields: [
        text("contactName", "Name"),
        text("contactRole", "Role", { placeholder: "Owner" }),
        { key: "contactPhone", label: "Best phone", kind: "tel" },
        { key: "contactEmail", label: "Best email", kind: "email" },
        choice("contactMethod", "Best way to reach you", ["Phone call", "Text", "Email"]),
      ],
    },
    {
      id: "profile", title: "Your Google profile", intro: "Please don't type passwords here. We only need you to add us as a manager.",
      fields: [
        choice("profileStatus", "Do you have a Google Business Profile?", ["Yes, and it's verified", "Yes, but it isn't verified", "It's suspended", "No", "Not sure"]),
        url("profileLink", "Link to your profile on Google Maps"),
        choice("profileAccess", "Have you added us as a manager?", ACCESS),
        text("category", "Main category", { placeholder: "Cabinet maker", help: "The one that best says what you are." }),
        long("categories", "Other categories", { help: "One per line. Google allows up to 9.", max: 600 }),
        long("profileProblems", "Any problems with it?", { help: "Duplicate profiles, an old address, someone else has control, and so on." }),
      ],
    },
    {
      id: "address", title: "Address",
      fields: [
        choice("serviceType", "How do you serve customers?", ["They come to us", "We go to them", "Both"], { help: "If customers don't come to you, Google asks you to keep your address hidden." }),
        text("street", "Street address"),
        text("suite", "Suite or unit"),
        text("city", "City or town"),
        text("state", "State"),
        text("zip", "ZIP code"),
        text("parking", "Parking or directions", { placeholder: "Park behind the building" }),
      ],
    },
    {
      id: "branches", title: "Other business locations", intro: "Only if you have more than one staffed location.",
      list: "branches", item: "location", nameKey: "name",
      fields: [
        text("name", "Location name"),
        text("address", "Full address"),
        { key: "phone", label: "Phone", kind: "tel" },
        url("profileLink", "Google Maps link"),
        text("hours", "Hours, if different"),
      ],
    },
    {
      id: "hours", title: "Hours",
      fields: [
        { key: "hours", label: "Regular hours", kind: "hours" },
        long("specialHours", "Holidays and seasonal hours"),
        choice("emergency", "Do you take emergency calls?", ["Yes, any time", "Yes, during open hours", "No"]),
      ],
    },
    {
      id: "services", title: "Services", intro: "Add every service you offer. Each one also appears on the Website tab, where you can say more about it.",
      list: "services", item: "service", nameKey: "name",
      fields: [
        serviceName,
        text("price", "Price or starting price", { placeholder: "From $450, or Free estimate" }),
        long("shortDescription", "Short description for Google", { max: 300 }),
      ],
    },
    {
      id: "towns", title: "Towns and areas you serve", intro: "Google allows up to 20. Put the ones that matter most first. Each one also appears on the Website tab.",
      list: "towns", item: "town", nameKey: "name",
      fields: [
        townName,
        choice("priority", "How important is it?", ["We want more work here", "We serve it", "Only for bigger jobs"]),
      ],
    },
    {
      id: "attributes", title: "Good to know",
      fields: [
        checks("attributes", "Tick everything that is true", ["Free estimates", "Online appointments", "Appointment required", "Wheelchair accessible entrance", "Veteran-owned", "Women-owned", "Family-owned", "Licensed", "Insured", "Offers financing", "Offers a warranty"]),
        checks("payments", "Payment you accept", ["Cash", "Check", "Credit cards", "Debit cards", "Apple Pay or Google Pay", "Bank transfer", "Venmo, PayPal or Zelle"]),
        text("languages", "Languages spoken"),
        url("bookingLink", "Booking link, if you have one"),
        url("reviewLink", "Google review link, if you know it"),
      ],
    },
  ],
};

const WEBSITE: Tab = {
  id: "website",
  label: "Website",
  intro: "This is what we use to write your homepage, service pages and town pages. Plain notes are fine. We do the writing.",
  sections: [
    {
      id: "site", title: "Your website now",
      fields: [
        choice("siteStatus", "Which fits best?", ["I have a website and want to keep it", "I have a website and want a new one", "I don't have a website"]),
        text("domain", "Domain name", { placeholder: "smithroofing.com" }),
        text("domainHost", "Where did you buy the domain?", { placeholder: "GoDaddy" }),
        text("siteHost", "Who built or hosts the website?"),
        choice("siteAccess", "Can we get into the website?", ACCESS),
        choice("analyticsAccess", "Can we get into Google Analytics and Search Console?", ACCESS),
        long("siteLikes", "What do you like about it, and what don't you?"),
      ],
    },
    {
      id: "pages", title: "Pages", intro: "One box for each page of the website, with its photos and what it should say.",
      list: "pages", item: "page", nameKey: "name", suggestPages: true,
      fields: [
        text("name", "Page name", { placeholder: "About us" }),
        choice("kind", "What kind of page?", ["Main page", "Service page", "Town page", "Blog or advice", "Something else"]),
        choice("exists", "Do you have this page now?", ["Yes, keep it", "Yes, but rewrite it", "No, it's new"]),
        url("currentLink", "Link to the page you have now"),
        long("description", "Describe the page", { help: "Who is it for, and what should they learn from it?" }),
        text("headline", "Headline idea"),
        long("mustSay", "What must it say?", { help: "One point per line." }),
        files("photos", "Photos for this page", { image: WEB_IMAGE, help: "Say what each one shows. We turn them into WebP so the page loads fast." }),
        text("button", "What should visitors do on this page?", { placeholder: "Ask for a quote" }),
        text("search", "What would someone type into Google to find this page?"),
      ],
    },
    {
      id: "hero", title: "Top of the homepage", intro: "The first thing visitors see.",
      fields: [
        text("headline", "Headline idea", { placeholder: "New cabinet doors without a full remodel" }),
        long("oneSentence", "What do you do, in one or two sentences?", { help: "Say it the way you would to a neighbor." }),
        choice("mainAction", "What should visitors do first?", ["Call us", "Ask for a quote", "Book an appointment", "Visit the shop", "Buy online"]),
        text("buttonText", "Words on the main button", { placeholder: "Get a free estimate" }),
        long("offer", "Current offer or special", { help: "Include the end date and any limits." }),
      ],
    },
    {
      id: "customers", title: "Your customers",
      fields: [
        long("idealCustomer", "Who is your best kind of customer?", { help: "Homeowners, builders, landlords, a certain age or area." }),
        long("problems", "What problem do they have when they call?"),
        long("worries", "What are they worried about?", { help: "Cost, mess, being ripped off, how long it takes." }),
        long("result", "What is better for them once you've finished?"),
        long("notFor", "What work do you turn down?"),
      ],
    },
    {
      id: "reasons", title: "Why people choose you", intro: "Three to six reasons. Real numbers help, such as years in business or jobs finished.",
      list: "reasons", item: "reason", nameKey: "name",
      ideas: [
        "Family owned and local", "Years of experience", "Licensed and insured", "Upfront, written prices", "One crew from start to finish",
        "We show up when we say we will", "We clean up every day", "Work backed by a warranty", "Free estimates", "The owner is on every job", "Top reviews from neighbors", "Fast turnaround",
      ],
      fields: [
        text("name", "Reason", { placeholder: "One crew from start to finish" }),
        long("detail", "Tell us more", { help: "Back it up with a fact: a number, a promise, or how you do it.", placeholder: "Example: The same two people measure, build and install your job. We've worked this way since 2009, and you always have one number to call." }),
      ],
    },
    {
      id: "website-services", title: "Services", intro: "These are the same services as on your Google Business Profile tab. Adding, renaming or removing one here changes it there too.",
      list: "services", item: "service", nameKey: "name",
      fields: [
        serviceName,
        choice("importance", "How important is it?", ["Main service", "Regular service", "Small extra"]),
        long("description", "Describe the service", { help: "What it is, and what you actually do on the job." }),
        long("included", "What's included?", { help: "One per line." }),
        long("notIncluded", "What isn't included?"),
        long("goodFor", "Who is it right for?"),
        long("problem", "What problem does it solve?"),
        long("process", "How does the job go, step by step?"),
        text("timeline", "How long does it take?", { placeholder: "2 to 3 days" }),
        long("materials", "Materials, brands or options"),
        long("priceNotes", "What makes the price go up or down?"),
        text("warranty", "Warranty on this service"),
        long("questions", "Questions customers ask about it"),
        url("photos", "Link to photos of this service"),
      ],
    },
    {
      id: "website-towns", title: "Towns and areas", intro: "These are the same towns as on your Google Business Profile tab. Details only a local would know make a town page worth reading.",
      list: "towns", item: "town", nameKey: "name",
      fields: [
        townName,
        choice("ownPage", "Should this town have its own page?", ["Yes", "No", "You decide"]),
        long("townServices", "Which services do you offer there?", { help: "Leave blank if you offer all of them." }),
        long("jobs", "Jobs you've done there", { help: "Type of job, neighborhood and roughly when. Leave out customer names and street addresses." }),
        long("local", "Anything different about working there?", { help: "Age of the homes, permits, weather, travel fee." }),
      ],
    },
    {
      id: "steps", title: "How you work", intro: "What happens from the first call to the finished job.",
      list: "steps", item: "step", nameKey: "name",
      fields: [text("name", "Step", { placeholder: "Free visit and measure" }), long("detail", "What happens")],
    },
    {
      id: "about", title: "About the business",
      fields: [
        text("owner", "Owner's name"),
        text("years", "Years in business"),
        long("story", "How did it start?"),
        long("values", "What matters to you in how you work?"),
        long("licenses", "Licenses and insurance", { help: "Type, number and state." }),
        long("awards", "Certifications, awards and memberships"),
        long("guarantee", "Guarantee or warranty", { help: "Exactly what you promise, and for how long." }),
        long("community", "Community work or sponsorships"),
      ],
    },
    {
      id: "team", title: "Your team", intro: "Only people who are happy to be on the website.",
      list: "team", item: "person", nameKey: "name",
      fields: [text("name", "Name"), text("role", "Role"), long("bio", "A few words about them")],
    },
    {
      id: "reviews", title: "Customer reviews", intro: "Real reviews only, word for word.",
      list: "reviews", item: "review", nameKey: "name",
      fields: [
        text("name", "Customer's name as it should appear", { placeholder: "Dana R." }),
        text("town", "Town"),
        text("service", "Service"),
        long("quote", "What they said"),
        text("source", "Where is it from?", { placeholder: "Google, Facebook, a card" }),
      ],
    },
    {
      id: "projects", title: "Projects to show off",
      list: "projects", item: "project", nameKey: "name",
      fields: [
        text("name", "Project", { placeholder: "White oak kitchen" }),
        text("town", "Town"),
        text("service", "Service"),
        long("detail", "What was the problem, and what did you do?"),
        url("photos", "Link to photos"),
      ],
    },
    {
      id: "faqs", title: "Common questions",
      list: "faqs", item: "question", nameKey: "name",
      fields: [text("name", "Question", { placeholder: "Do you charge for estimates?" }), long("answer", "Your answer")],
    },
    {
      id: "booking", title: "Leads, quotes and booking", intro: "Your CRM uses these too.",
      fields: [
        { key: "leadEmail", label: "Send new leads to this email", kind: "email" },
        { key: "leadPhone", label: "Text new leads to this number", kind: "tel" },
        text("replyTime", "How fast do you usually reply?", { placeholder: "Same day" }),
        choice("estimates", "How do you give prices?", ["Free visit", "Paid visit", "Over the phone", "From photos", "Set prices"]),
        text("minimumJob", "Smallest job you take"),
        text("averageJob", "Average job size"),
        long("quoteQuestions", "What do you need to know before you can quote?"),
        text("deposit", "Deposit and payment terms"),
        text("crm", "What do you use to track customers now?", { placeholder: "Paper, spreadsheet, a CRM" }),
      ],
    },
    {
      id: "look", title: "Look and feel", intro: "Your logo and photos go on the Images tab.",
      fields: [
        text("colors", "Your colors"),
        text("style", "Three words for how it should feel", { placeholder: "Friendly, solid, local" }),
        long("sitesYouLike", "Websites you like, and why"),
        long("wordsToUse", "Words or phrases you use a lot"),
        long("wordsToAvoid", "Words or claims to avoid"),
      ],
    },
    {
      id: "competitors", title: "Competitors",
      list: "competitors", item: "competitor", nameKey: "name",
      fields: [text("name", "Business name"), url("website", "Website"), long("detail", "What do they do well, and what do you do better?")],
    },
    {
      id: "extra", title: "Anything else",
      fields: [
        long("searches", "What would someone type into Google to find you?", { help: "One per line." }),
        long("notes", "Anything we should know?"),
      ],
    },
  ],
};

const network = (id: string, title: string, extra: Field[] = []): FieldSection => ({
  id, title, fields: [url(`${id}Link`, "Page or profile link"), choice(`${id}Access`, "Have you given us access?", ACCESS), ...extra],
});

const SOCIAL: Tab = {
  id: "social",
  label: "Social media",
  intro: "Fill in the ones you have and skip the rest. Please don't type passwords here. We'll show you how to add us to each account.",
  sections: [
    network("facebook", "Facebook", [text("facebookName", "Page name")]),
    network("instagram", "Instagram", [text("instagramHandle", "Username", { placeholder: "@smithroofing" }), choice("instagramLinked", "Is it linked to your Facebook page?", ["Yes", "No", "Not sure"])]),
    network("youtube", "YouTube"),
    network("tiktok", "TikTok"),
    network("linkedin", "LinkedIn"),
    network("pinterest", "Pinterest"),
    network("nextdoor", "Nextdoor"),
    {
      id: "other-social", title: "Other accounts and listings", intro: "Yelp, Angi, Houzz, X, the Better Business Bureau and so on.",
      list: "otherSocial", item: "account", nameKey: "name",
      fields: [text("name", "Name"), url("link", "Link"), choice("access", "Have you given us access?", ACCESS)],
    },
    {
      id: "posting", title: "What to post",
      fields: [
        checks("postTopics", "What are you happy for us to post about?", ["Finished jobs", "Before and after photos", "Tips for customers", "Offers", "Team and behind the scenes", "Customer reviews", "Community events", "Open appointments"]),
        choice("postOften", "How often?", ["Once a week", "2 to 3 times a week", "Most days", "You decide"]),
        choice("postApproval", "Do you want to see posts first?", ["Yes, every one", "Only offers and prices", "No, go ahead"]),
        text("postVoice", "How should posts sound?", { placeholder: "Friendly and to the point" }),
        text("hashtags", "Hashtags you use"),
        long("postDates", "Dates, seasons or events to post about"),
        long("postAvoid", "Anything we should never post?"),
      ],
    },
  ],
};

const FACEBOOK_ADS: Tab = {
  id: "facebook-ads",
  label: "Facebook ads",
  intro: "For ads on Facebook and Instagram. Add ads you already have, or notes for ones you'd like us to make.",
  sections: [
    {
      id: "facebook-account", title: "Your ad account", intro: "Please don't type passwords here. We'll show you how to give us access.",
      fields: [
        choice("facebookAdsRun", "Have you run Facebook ads before?", ["Yes, running now", "Yes, in the past", "No"]),
        choice("facebookAdsAccess", "Can we get into your ad account?", ACCESS),
        text("facebookBudget", "Monthly budget for the ads", { placeholder: "$500", help: "What you pay Facebook." }),
        choice("facebookGoal", "What should the ads bring you?", ["Phone calls", "Quote requests", "Messages", "Bookings", "Visits to the shop", "Online sales"]),
        choice("facebookLeadForm", "Where should people go?", ["A form on Facebook", "My website", "Messenger", "You decide"]),
        long("facebookAudience", "Who should see the ads?", { help: "Homeowners, an age range, interests. We use the towns from your Google Business Profile tab." }),
        long("facebookResults", "What has worked before, and what hasn't?"),
      ],
    },
    {
      id: "facebook-ads-list", title: "Your ads", intro: "One box for each ad. Bring in a Canva design with its link, upload the finished picture or video, or do both.",
      list: "facebookAds", item: "ad", nameKey: "name",
      fields: [
        text("name", "Name for this ad", { placeholder: "Spring refacing offer" }),
        choice("status", "Where is it at?", ["Ready to run", "Needs work", "Just an idea", "Running now", "Ran before"]),
        url("canva", "Canva design link", { placeholder: "https://www.canva.com/design/", help: "In Canva, press Share, let anyone with the link view it, then copy the link." }),
        files("files", "Upload pictures or videos"),
        long("primaryText", "Ad copy", { help: "The main text above the picture. Put the most important part first, because Facebook cuts long text short.", max: 2000 }),
        long("headlines", "Headlines", { help: "One per line. Give us a few to test. Short ones work best." }),
        text("linkDescription", "Line under the headline"),
        choice("button", "Button", ["Learn more", "Get quote", "Call now", "Send message", "Book now", "Sign up", "Get offer", "Shop now", "Contact us"]),
        url("landingPage", "Page it should open"),
        text("service", "Service it promotes"),
        long("offer", "Offer, end date and limits"),
        long("adNotes", "Notes for us"),
      ],
    },
  ],
};

const GOOGLE_ADS: Tab = {
  id: "google-ads",
  label: "Google Ads",
  intro: "Everything we need to build your Google ads. Guesses are fine. We check the numbers and finish the wording.",
  sections: [
    {
      id: "google-ads-account", title: "Your Google Ads account", intro: "Please don't type passwords here. We'll send you a request to accept.",
      fields: [
        choice("googleAdsRun", "Have you run Google ads before?", ["Yes, running now", "Yes, in the past", "No"]),
        text("googleAdsId", "Customer ID", { placeholder: "123-456-7890", help: "The 10-digit number at the top of your Google Ads account." }),
        choice("googleAdsAccess", "Can we get into the account?", ACCESS),
        choice("googleAdsBilling", "Is a payment card set up in it?", ["Yes", "No", "Not sure"], { help: "You pay Google directly. Don't type card details here." }),
        choice("googleAdsVerified", "Has Google asked you to verify who you are?", ["Yes, and it's done", "Yes, not done yet", "No", "Not sure"]),
        long("googleAdsResults", "What has worked before, and what hasn't?"),
      ],
    },
    {
      id: "google-ads-goal", title: "Goal and budget",
      fields: [
        choice("googleGoal", "What should the ads bring you?", ["Phone calls", "Quote requests", "Bookings", "Visits to the shop", "Online sales"]),
        text("googleBudget", "Monthly budget for the ads", { placeholder: "$1,000", help: "What you pay Google." }),
        text("googleStart", "When should they start?"),
        text("jobValue", "What is a typical job worth to you?", { placeholder: "$4,500" }),
        text("closeRate", "Out of 10 leads, how many become customers?"),
        text("leadCost", "Most you'd pay for one good lead"),
        long("capacity", "How many new jobs can you take on each month?"),
      ],
    },
    {
      id: "google-ads-where", title: "Where and when", intro: "We start with the towns and hours on your Google Business Profile tab.",
      fields: [
        long("adTowns", "Which towns should the ads focus on?", { help: "Leave blank to use all of them." }),
        long("adExclude", "Places you don't want calls from"),
        choice("adSchedule", "When should ads show?", ["Only when we can answer the phone", "All day, every day", "You decide"]),
        { key: "adPhone", label: "Phone number for the ads", kind: "tel" },
        choice("callTracking", "Is it OK to use a tracking number that forwards to your phone?", ["Yes", "No", "Tell me more"], { help: "It shows which calls came from the ads." }),
      ],
    },
    {
      id: "google-ads-list", title: "What to advertise", intro: "One box for each service you want to advertise. Start with the ones that earn you the most.",
      list: "googleAds", item: "service to advertise", nameKey: "name",
      fields: [
        text("name", "Service to advertise", { placeholder: "Kitchen cabinet refacing" }),
        choice("priority", "How important is it?", ["Start with this", "Add it next", "Maybe later"]),
        long("searches", "What would people type into Google?", { help: "One per line." }),
        long("negatives", "Searches you don't want to pay for", { help: "One per line, such as jobs, free, DIY." }),
        long("headlines", "Headlines", { help: "One per line, up to 15. Each can be up to 30 characters.", lineMax: 30 }),
        long("descriptions", "Descriptions", { help: "One per line, up to 4. Each can be up to 90 characters.", lineMax: 90 }),
        url("landingPage", "Page it should open"),
        text("price", "Price or starting price"),
        long("offer", "Offer, end date and limits"),
        long("different", "Why should they pick you for this?"),
        text("jobSize", "Smallest job worth advertising for"),
      ],
    },
    {
      id: "google-ads-extras", title: "Extra lines", intro: "Google can show these under your ad. Pictures for your ads go on the Images tab.",
      fields: [
        long("callouts", "Short selling points", { help: "One per line, up to 25 characters each, such as Free estimates or Family owned.", lineMax: 25 }),
        long("proof", "Facts we can use in ads", { help: "Years in business, jobs finished, rating, licenses. Only things you can prove." }),
      ],
    },
    {
      id: "sitelinks", title: "Extra links", intro: "Other pages people can open straight from the ad, such as Reviews or Our work.",
      list: "sitelinks", item: "link", nameKey: "name",
      fields: [
        text("name", "Link text", { max: 25, help: "Up to 25 characters." }),
        url("link", "Page"),
        text("line1", "First line under it", { max: 35 }),
        text("line2", "Second line under it", { max: 35 }),
      ],
    },
    {
      id: "google-ads-rules", title: "Rules to follow",
      fields: [
        long("adCompetitors", "Competitors you often lose jobs to"),
        long("adAvoid", "Words or claims we must not use"),
        long("adNotesGoogle", "Anything else about the ads?"),
      ],
    },
  ],
};

const folder = (id: string, title: string, intro: string, image: ImageRule): FieldSection => ({ id: `images-${id}`, title, intro, fields: [files(`${id}Images`, "Pictures in this folder", { image, maxFiles: 60 })] });

const IMAGES: Tab = {
  id: "images",
  label: "Images",
  intro: "Put each picture in the folder where it will be used. We get it ready for that place as you add it. Real photos of your work, team, shop and trucks do best.",
  sections: [
    folder("website", "Website", "Any size photo is fine. Each one becomes a WebP, which loads faster.", WEB_IMAGE),
    folder("facebook", "Facebook", "Pick the sizes you want, and we cut the picture to fit each one.", sized(["Square post", 1080, 1080], ["Tall post", 1080, 1350], ["Story or reel", 1080, 1920], ["Link or wide ad", 1200, 628], ["Page cover", 1640, 624])),
    folder("instagram", "Instagram", "Pick the sizes you want.", sized(["Tall post", 1080, 1350], ["Square post", 1080, 1080], ["Story or reel", 1080, 1920])),
    folder("google", "Google Business Profile", "Shown on Google Search and Maps. Use clear, honest photos without words on them.", sized(["Photo", 1200, 900], ["Square", 1200, 1200], ["Cover", 1600, 900])),
    folder("googleAds", "Google Ads", "Photos without words or logos on top work best.", sized(["Wide", 1200, 628], ["Square", 1200, 1200])),
    {
      id: "images-logo", title: "Logos", intro: "We keep these exactly as you send them. The largest one you have is best.",
      fields: [files("logoFiles", "Logo files")],
    },
    {
      id: "images-other", title: "Everything else",
      fields: [
        files("otherFiles", "Other pictures, videos and documents"),
        url("photosFolder", "Link to more photos", { help: "A shared Google Drive or Dropbox folder works well." }),
        choice("photoPermission", "Are the people and homes in these photos OK to show?", ["Yes, all of them", "Some of them", "Not sure"]),
        long("photoNotes", "Anything we should know about the photos?"),
      ],
    },
  ],
};

export const TABS: Tab[] = [GOOGLE, WEBSITE, IMAGES, SOCIAL, FACEBOOK_ADS, GOOGLE_ADS];

const sections = TABS.flatMap((t) => t.sections);
const FIELDS = new Map(sections.flatMap((s) => (s.list ? [] : s.fields)).map((f) => [f.key, f]));
/** Every field of a list, from all the tabs that show it. */
const LISTS = new Map<ListKey, Map<string, Field>>();
for (const s of sections) if (s.list) for (const f of s.fields) LISTS.set(s.list, (LISTS.get(s.list) ?? new Map()).set(f.key, f));

const limit = (f: Field) => f.max ?? (f.kind === "long" ? MAX_LONG : f.kind === "url" ? 1000 : MAX_SHORT);
export const maxLength = limit;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const own = (o: Record<string, unknown>, k: string) => (Object.hasOwn(o, k) ? o[k] : undefined);
const time = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");

export const maxFiles = (f: Field) => f.maxFiles ?? MAX_FILES;
function cleanFiles(f: Field, v: unknown): FileRef[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return v.slice(0, maxFiles(f)).flatMap((x) => isRecord(x) && typeof x.id === "string" && FILE_ID.test(x.id) && typeof x.name === "string" && typeof x.type === "string" && Object.hasOwn(FILE_TYPES, x.type)
    ? [{ id: x.id, name: x.name.slice(0, 200), type: x.type, size: Math.max(0, Math.floor(Number(x.size)) || 0), ...(typeof x.note === "string" && x.note ? { note: x.note.slice(0, MAX_SHORT) } : {}) }] : []);
}

function cleanAnswer(f: Field, v: unknown): Answer | undefined {
  if (f.kind === "files") return cleanFiles(f, v);
  if (f.kind === "checks") return Array.isArray(v) ? f.options!.filter((o) => v.includes(o)) : undefined;
  if (f.kind === "hours") {
    if (!isRecord(v)) return undefined;
    const out: Record<string, DayHours> = {};
    for (const day of DAYS) {
      const d = own(v, day);
      if (isRecord(d)) out[day] = { status: (["open", "closed", "24h"] as const).find((s) => s === d.status) ?? "", open: time(d.open), close: time(d.close) };
    }
    return out;
  }
  if (typeof v !== "string") return undefined;
  if (f.kind === "choice") return f.options!.includes(v) ? v : "";
  return v.slice(0, limit(f));
}

/** Keeps only known questions, at sane lengths. Everything saved goes through here. */
export function cleanData(input: unknown): PortalData {
  const out = emptyData();
  if (!isRecord(input)) return out;
  const fields = isRecord(input.fields) ? input.fields : {};
  for (const [key, f] of FIELDS) {
    const v = cleanAnswer(f, own(fields, key));
    if (v !== undefined) out.fields[key] = v;
  }
  const lists = isRecord(input.lists) ? input.lists : {};
  for (const [key, defs] of LISTS) {
    const items = own(lists, key);
    if (!Array.isArray(items)) continue;
    const seen = new Set<string>();
    out.lists[key] = items.slice(0, MAX_ITEMS).flatMap((raw) => {
      if (!isRecord(raw) || typeof raw.id !== "string" || !/^[\w-]{1,40}$/.test(raw.id) || seen.has(raw.id)) return [];
      seen.add(raw.id);
      const item: Item = { id: raw.id };
      for (const [k, f] of defs) {
        const v = cleanAnswer(f, own(raw, k));
        if (v !== undefined) item[k] = v as Item[string];
      }
      return [item];
    });
  }
  return out;
}

const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** An answer as plain text, or "" when there isn't one. */
export function answerText(v: Answer | undefined): string {
  if (v === undefined) return "";
  if (typeof v === "string") return v.trim();
  if (Array.isArray(v)) return v.map((x) => (typeof x === "string" ? x : x.name)).join(", ");
  return DAYS.filter((d) => v[d]?.status).map((d) => {
    const h = v[d];
    return `${d}: ${h.status === "closed" ? "Closed" : h.status === "24h" ? "Open 24 hours" : h.open && h.close ? `${clock(h.open)} to ${clock(h.close)}` : "Open, times not given"}`;
  }).join("\n");
}

const isFiles = (v: unknown): v is FileRef[] => Array.isArray(v) && typeof v[0] === "object";
/** Every uploaded file the answers use. */
export const filesIn = (d: PortalData): FileRef[] => [d.fields, ...Object.values(d.lists).flat()].flatMap((o) => Object.values(o as Record<string, unknown>)).filter(isFiles).flat();

/** Pages worth having that aren't on the list yet: the usual ones, each service, and towns marked for their own page. */
export function suggestedPages(d: PortalData): { name: string; kind: string }[] {
  const names = (key: ListKey, keep = (_: Item) => true) => (d.lists[key] ?? []).filter(keep).map((i) => answerText(i.name)).filter(Boolean);
  const all = [
    ...["Home", "About us", "Services", "Locations", "Our work"].map((name) => ({ name, kind: "Main page" })),
    { name: "Blog", kind: "Blog or advice" },
    { name: "Contact", kind: "Main page" },
    ...names("services").map((name) => ({ name, kind: "Service page" })),
    ...names("towns", (t) => t.ownPage === "Yes").map((name) => ({ name, kind: "Town page" })),
  ];
  const seen = new Set(names("pages").map((n) => n.toLowerCase()));
  return all.filter((p) => !seen.has(p.name.toLowerCase()) && seen.add(p.name.toLowerCase()));
}

/** Sample answers this list doesn't use yet. */
export const unusedIdeas = (s: ListSection, items: Item[]): { name: string }[] => {
  const used = new Set(items.map((i) => answerText(i[s.nameKey]).toLowerCase()));
  return (s.ideas ?? []).filter((name) => !used.has(name.toLowerCase())).map((name) => ({ name }));
};

/** Whether anything in this section has been answered. A shared list's names count only where nothing else would. */
export function sectionStarted(s: Section, d: PortalData): boolean {
  if (!s.list) return s.fields.some((f) => answerText(d.fields[f.key]));
  const shared = s.id.startsWith("website-");
  return (d.lists[s.list] ?? []).some((i) => s.fields.some((f) => !(shared && f.key === s.nameKey) && answerText(i[f.key])));
}
