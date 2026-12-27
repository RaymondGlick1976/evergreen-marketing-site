// Done-for-you services. Buyers reserve a spot: Stripe saves their card and charges nothing.
// Raymond charges it himself in Stripe when the "charged" moment below arrives.
export type Service = {
  slug: string;
  name: string;
  blurb: string;
  price: string;
  /** Exactly when money is taken; shown to the buyer and stored with the reservation. */
  charged: string;
  /** Replaces "No contracts." under the form. */
  terms?: string;
  /** Replaces the Google Business Profile checkbox: what the buyer must already have. */
  needs?: string;
  /** No longer sold. Kept so people who already reserved it still see the price and terms they agreed to. */
  retired?: true;
};

const WEBSITE = "Nothing is due until your website is finished and you sign off. The setup fee is charged then, and the monthly fee starts after that. After 12 monthly payments the website is yours. If you stop earlier, it stays with us unless you pay $147 for each month left.";
const CUSTOM = "Half of the setup fee is charged once we confirm your spot and are ready to start, and half when you sign off. The $97 a month starts after that. After 12 monthly payments the CRM is yours. If you stop earlier, it stays with us unless you pay $97 for each month left.";

const APP = "The Ledgerline CRM app is included while your plan is active, and is $59 a month after that if you keep it. ";
const START = "The $497 setup and your first month are charged once we confirm your spot and are ready to start. You pay Google and Facebook directly for your ads. ";
const NO_MINIMUM = "Month to month from the start. Cancel anytime.";
const THREE_MONTHS = "3-month minimum, then month to month.";
const NEEDS = "My business has a verified Google Business Profile, Google Search Console, Google Analytics, Google Ads, a Facebook business page with an ad account, and a website, and I will give access to each one.";

export const SERVICES: Record<string, Service> = Object.fromEntries(([
  { slug: "basic", name: "Basic", blurb: "A full audit of all your accounts every month with a clear list of what to fix, plus 1 new Google ad, 1 new Facebook ad and 2 Google profile posts. You make the fixes.", price: "$497 setup, then $397 a month", charged: START + NO_MINIMUM, terms: NO_MINIMUM, needs: NEEDS, retired: true },
  { slug: "growth", name: "Growth", blurb: "Everything in Google Profile, plus a full audit of all six accounts every month, up to 4 hours of fixes, up to 2 new website pages, 1 new Google ad, 1 new Facebook ad and the Ledgerline CRM app.", price: "$497 setup, then $997 a month", charged: START + APP + THREE_MONTHS, terms: THREE_MONTHS, needs: NEEDS },
  { slug: "full-machine", name: "Full Machine", blurb: "Everything in Growth, with up to 8 hours of fixes, up to 4 new website pages a month, weekly ad checks, 4 posts a month on up to 2 Google profiles and a monthly 30-minute call.", price: "$497 setup, then $1,897 a month", charged: START + APP + THREE_MONTHS, terms: THREE_MONTHS, needs: NEEDS },
  { slug: "foundation", name: "Foundation website", blurb: "A website built to be found, and kept up every month.", price: "$497 setup, then $147 a month", charged: WEBSITE },
  { slug: "basic-crm", name: "Basic CRM setup", blurb: "A ready-made contractor CRM, installed and set up for you. Yours to keep from day one.", price: "$497 setup. Support is optional at $97 a month", charged: "Nothing is due until your CRM is set up and you sign off. The $497 is charged then. The $97 monthly support starts only if you ask for it.", retired: true },
  { slug: "custom-crm", name: "Custom CRM setup", blurb: "A CRM built around the way you work, with custom fields, your own deal stages and templates, testing and training.", price: "$1,500 setup, then $97 a month", charged: CUSTOM, retired: true },
  { slug: "custom-crm-data", name: "Custom CRM setup + data entry", blurb: "A custom CRM with your customers and pricing already loaded. Covers up to 1,000 clean, properly formatted records. Cleanup or rebuilding data by hand is quoted separately.", price: "Setup starting at $2,500, then $97 a month", charged: "We agree on the exact setup price with you before anything is charged. " + CUSTOM, retired: true },
  { slug: "profile-optimization", name: "Google Business Profile optimization", blurb: "A one-time tune-up of your verified Google Business Profile.", price: "$297 one time", charged: "The $297 is charged once we confirm your spot and are ready to start." },
  { slug: "profile-management", name: "Google Profile", blurb: "Your Google Business Profile looked after every month: 4 posts, up to 8 job photos you send us, review replies and a monthly score. Covers one location.", price: "$297 a month. Extra locations are $197 a month each", charged: "The first month is charged once we confirm your spot and are ready to start. " + NO_MINIMUM, terms: NO_MINIMUM },
  { slug: "ads", name: "Ads management", blurb: "Google Ads, or Facebook and Instagram ads. Setup includes campaign creation, conversion tracking and initial testing.", price: "$497 setup per platform, then $497 a month", charged: "The setup fee and first month are charged once we confirm your spot and are ready to start. Ad spend is paid by you, directly to Google or Facebook. Pause or cancel anytime.", retired: true },
] satisfies Service[]).map((s) => [s.slug, s]));
