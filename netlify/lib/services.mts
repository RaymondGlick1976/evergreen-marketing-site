// Done-for-you services. Buyers reserve a spot: Stripe saves their card and charges nothing.
// Raymond charges it himself in Stripe when the "charged" moment below arrives.
export type Service = {
  slug: string;
  name: string;
  blurb: string;
  price: string;
  /** Exactly when money is taken; shown to the buyer and stored with the reservation. */
  charged: string;
};

const WEBSITE = "Nothing is due until your website is finished and you sign off. The setup fee is charged then, and the monthly fee starts after that. After 12 monthly payments the website is yours. We will move it to your own accounts once, free, if you ask. If you stop earlier, it stays with us unless you pay $147 for each payment left.";
const CUSTOM = "Half of the setup fee is charged once we confirm your spot and are ready to start, and half when you sign off. The $97 a month starts after that. After 12 monthly payments the CRM is yours. We will move it to your own accounts once, free, if you ask. If you stop earlier, it stays with us unless you pay $97 for each payment left.";

export const SERVICES: Record<string, Service> = Object.fromEntries(([
  { slug: "foundation", name: "Foundation", blurb: "A website built to be found, and kept up every month.", price: "$497 setup, then $147 a month", charged: WEBSITE },
  { slug: "growth", name: "Growth", blurb: "Foundation, plus new pages, weekly Google Business Profile management for one location, work on turning visitors into calls, and a monthly lead report.", price: "$497 setup, then $497 a month", charged: WEBSITE },
  { slug: "full-machine", name: "Full Machine", blurb: "Your website, Google profile (up to 3 locations) and CRM working together, with follow-up emails we write and improve every month and a monthly pipeline report.", price: "$897 setup, then $697 a month", charged: WEBSITE + " The basic CRM is yours from day one." },
  { slug: "basic-crm", name: "Basic CRM setup", blurb: "A ready-made contractor CRM, installed and set up for you. Yours to keep from day one.", price: "$497 setup. Support is optional at $97 a month", charged: "Nothing is due until your CRM is set up and you sign off. The $497 is charged then. The $97 monthly support starts only if you ask for it." },
  { slug: "custom-crm", name: "Custom CRM setup", blurb: "A CRM built around the way you work, with custom fields, your own deal stages and templates, testing and training.", price: "$1,500 setup, then $97 a month", charged: CUSTOM },
  { slug: "custom-crm-data", name: "Custom CRM setup + data entry", blurb: "A custom CRM with your customers and pricing already loaded. Covers up to 1,000 clean, properly formatted records. Cleanup or rebuilding data by hand is quoted separately.", price: "Setup starting at $2,500, then $97 a month", charged: "We agree on the exact setup price with you before anything is charged. " + CUSTOM },
  { slug: "profile-optimization", name: "Google Business Profile optimization", blurb: "A one-time tune-up of your verified Google Business Profile.", price: "$297 one time", charged: "The $297 is charged once we confirm your spot and are ready to start." },
  { slug: "profile-management", name: "Google Business Profile management", blurb: "Your profile looked after every month: 4 posts, up to 8 job photos you send us, and review replies. Covers one location.", price: "$297 a month. Extra locations are $197 a month each", charged: "The first month is charged once we confirm your spot and are ready to start. Pause or cancel anytime." },
  { slug: "ads", name: "Ads management", blurb: "Google Ads, or Facebook and Instagram ads. Setup includes campaign creation, conversion tracking and initial testing.", price: "$497 setup per platform, then $497 a month", charged: "The setup fee and first month are charged once we confirm your spot and are ready to start. Ad spend is paid by you, directly to Google or Facebook. Pause or cancel anytime." },
] satisfies Service[]).map((s) => [s.slug, s]));
