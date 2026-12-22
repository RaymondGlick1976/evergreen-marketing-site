// Writes the Claude Code prompt on /starter-kit-setup/. Runs in the visitor's browser; nothing is sent anywhere.
export type SetupDetails = {
  business: string; appName: string; email: string; computer: "Mac" | "Windows" | "Linux";
  github: string; repo: string; supabase: string; site: string; domain: string;
  stripe: boolean; google: boolean;
};
export type Errors = Partial<Record<keyof SetupDetails, string>>;

export const emptyDetails: SetupDetails = { business: "", appName: "", email: "", computer: "Windows", github: "", repo: "my-crm", supabase: "", site: "", domain: "", stripe: false, google: false };

const SECRET = /(sb_secret_|sbp_|\bsk_|\brk_|whsec_|\bre_[A-Za-z0-9]{6}|gh[pousr]_|github_pat_|nfp_|sk-ant-|eyJ[A-Za-z0-9_-]{10})/;
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f`]/g, " ").replace(/\s+/g, " ").trim();

/** Accepts a username or a pasted profile link. */
const githubName = (s: string) => clean(s).replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "");
/** Accepts the project URL, the dashboard link, or the bare project ref. */
const projectRef = (s: string) => clean(s).match(/(?:^|\/\/|project\/)([a-z0-9]{20})(?:\.supabase\.co|[/?#]|$)/)?.[1] ?? "";
const siteName = (s: string) => clean(s).toLowerCase().replace(/^https?:\/\//, "").replace(/\.netlify\.app.*$/, "").replace(/\/$/, "");
const domainName = (s: string) => clean(s).toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/^.*@/, "").replace(/\/.*$/, "");

export function normalize(d: SetupDetails): SetupDetails {
  return { ...d, business: clean(d.business), appName: clean(d.appName), email: clean(d.email), github: githubName(d.github), repo: clean(d.repo).replace(/\s+/g, "-") || "my-crm", supabase: projectRef(d.supabase), site: siteName(d.site), domain: domainName(d.domain) };
}

export function check(raw: SetupDetails): Errors {
  const e: Errors = {};
  const d = normalize(raw);
  if (!d.business) e.business = "Enter your business name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = "Enter the email you'll sign in with.";
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(d.github)) e.github = "Enter your GitHub username. It's in the address of your profile page.";
  if (!/^[\w.-]{1,100}$/.test(d.repo)) e.repo = "Use letters, numbers and dashes only.";
  if (raw.supabase.trim() && !d.supabase) e.supabase = "That doesn't look like a project URL. It looks like https://abcdefghijklmnopqrst.supabase.co. You can also leave this blank.";
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(d.site)) e.site = "Use letters, numbers and dashes only, like smith-roofing-crm.";
  if (raw.domain.trim() && !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(d.domain)) e.domain = "Enter a domain like smithroofing.com, or leave this blank.";
  for (const k of Object.keys(raw) as (keyof SetupDetails)[]) {
    const v = raw[k];
    if (typeof v === "string" && SECRET.test(v)) e[k] = "That looks like a secret key. Keep it out of this page. Claude will show you the safe place to put it.";
  }
  return e;
}

const RESEND_KEY = " Then show me how to create a Resend API key and which line of .env it goes on. When I say I've saved the file, run scripts/check-setup.js and sort out anything it says is missing.";

export function buildPrompt(raw: SetupDetails): string {
  const d = normalize(raw);
  const url = `https://${d.site}.netlify.app`;
  const optional = [
    d.stripe && "Stripe card payments: follow section 7 of SETUP.md. Start with test keys. The webhook must listen to connected accounts.",
    d.google && "Google Calendar sync: follow section 8 of SETUP.md.",
  ].filter(Boolean) as string[];
  const steps = [
    `Check my computer (${d.computer}) for Git and Node.js, and for the GitHub, Supabase and Netlify command-line tools. Tell me what's missing and why it's needed, then help me install it.`,
    `Put the code on GitHub.${d.appName ? ` First run the rename script so the app is called "${d.appName}" (see section 6 of SETUP.md).` : ""} Confirm .env is in .gitignore. Then create a PRIVATE repository named "${d.repo}" under my personal account, ${d.github}, not an organization, and push this folder to it. If that repository already exists and isn't empty, stop and ask me.`,
    d.supabase
      ? `Set up the database in my Supabase project with the ref "${d.supabase}". First check that its public schema has no tables. If it has any, stop and ask me. Then run database/00-ALL-IN-ONE.sql on it once.`
      : `Set up the database. Create a new project on Supabase's free plan, asking me which region is closest and letting me set the database password myself. Then run database/00-ALL-IN-ONE.sql on it once.`,
    "Check the database worked: the tables exist, row-level security is on for every one, and the authenticated role can select from the customers table. If the command line can't run the file, walk me through pasting it into Supabase's SQL Editor.",
    `Create .env from .env.example. Fill in the values that aren't secret: SUPABASE_URL, SITE_URL=${url} (no slash at the end) and EMAIL_FROM. Then tell me exactly where to find the two Supabase keys and which lines to paste them on. Use Supabase's new keys: the publishable key goes in SUPABASE_ANON_KEY and the secret key goes in SUPABASE_SERVICE_ROLE_KEY.`,
    d.domain
      ? `Set up email with Resend for ${d.domain}, with EMAIL_FROM=notifications@${d.domain}. Walk me through adding the domain in Resend and each DNS record at the company where I manage the domain. Only add records. Never change or delete the ones already there, because my current email may depend on them.${RESEND_KEY}`
      : "Set up email with Resend. I don't have a domain ready, so use EMAIL_FROM=onboarding@resend.dev for now. Explain that this can only send to my own email address, and that I need a domain before I email customers." + RESEND_KEY,
    `Put it online with Netlify. Create a site named "${d.site}" on my free team, connect it to the GitHub repository so each change I push goes live, and import the variables from .env. The build settings are already in netlify.toml. If the name is taken, ask me for another and update SITE_URL to match. Set the variables before the first publish, because each publish uses some of my free monthly credits.`,
    `Open ${url}/admin/signup.html with me so I can create the business "${d.business}" with my email, ${d.email}. I'll type the password myself.`,
    "Test it with me: sign in, add a customer, create a quote, email it to me, open the link and accept it. Then sign in to the customer portal. Fix anything that fails before moving on.",
    ...optional,
    "Finish with a short summary: my CRM's address, what each account does, how to make a change later, and how to back up my data. Remind me that Supabase's free plan has no automatic backups and pauses a project after a week without activity.",
  ];
  return `Set up my CRM from this folder and connect everything together. It's the Contractor CRM Starter Kit. Read CLAUDE.md and SETUP.md before you do anything.

I'm not a developer. Use plain words, take one step at a time, and wait for me whenever I need to click, sign in or paste something.

MY DETAILS
- Business: ${d.business}
- My email: ${d.email}
- Computer: ${d.computer}
- GitHub username: ${d.github}
- Repository name: ${d.repo}
- Supabase project: ${d.supabase ? `https://${d.supabase}.supabase.co` : "not created yet"}
- Netlify site: ${url}
- Email domain: ${d.domain || "none yet"}

RULES
- Never ask me to paste a password or secret key into this chat. I'll paste keys into the .env file myself. Don't print that file or repeat what's in it.
- Never put .env or a secret key on GitHub, or anywhere the browser can see it. (Supabase's publishable key is meant to be public.)
- I'll sign in to GitHub, Supabase, Netlify and Resend in my own browser. Open each sign-in for me and wait.
- Ask me before anything that costs money, deletes something, makes something public or changes an account I already use for something else.
- These tools change. Check a command's built-in help before you use it, and if a step here doesn't match what you see, tell me and find the current way.
- After each step, check that it really worked and tell me in one or two sentences.

STEPS
${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Start by telling me in a few lines what you're about to do. Then begin with step 1.`;
}
