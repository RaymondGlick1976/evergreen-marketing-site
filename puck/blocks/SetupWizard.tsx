"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { Check, Copy, ExternalLink, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { backgroundField } from "../fields";
import { Section, SectionHeading, type Bg } from "../section";
import { buildPrompt, check, emptyDetails, type Errors, type SetupDetails } from "@/lib/setup-prompt";

type AccountKey = "claude" | "github" | "supabase" | "netlify" | "resend";
export type SetupWizardProps = {
  heading: string; intro: string; background: Bg;
  accounts: { key: AccountKey; name: string; purpose: string; cost: string; url: string; linkLabel: string; steps: string }[];
  promptHeading: string; promptIntro: string; afterSteps: string;
};

export const SetupWizard: ComponentConfig<SetupWizardProps> = {
  label: "Starter Kit setup wizard",
  fields: {
    heading: { type: "text", label: "Heading" },
    intro: { type: "textarea", label: "Intro text" },
    background: backgroundField,
    accounts: {
      type: "array",
      label: "Accounts",
      getItemSummary: (i) => i.name || "Account",
      defaultItemProps: { key: "github", name: "GitHub", purpose: "", cost: "Free", url: "https://github.com/signup", linkLabel: "Create an account", steps: "" },
      arrayFields: {
        key: { type: "select", label: "Which boxes to show beside it", options: ["claude", "github", "supabase", "netlify", "resend"].map((v) => ({ label: v, value: v })) },
        name: { type: "text", label: "Name" },
        purpose: { type: "text", label: "What it does" },
        cost: { type: "text", label: "Cost label" },
        url: { type: "text", label: "Sign-up link" },
        linkLabel: { type: "text", label: "Sign-up button text" },
        steps: { type: "textarea", label: "Steps (one per line)" },
      },
    },
    promptHeading: { type: "text", label: "Prompt section heading" },
    promptIntro: { type: "textarea", label: "Prompt section intro" },
    afterSteps: { type: "textarea", label: "What to do with the prompt (one step per line)" },
  },
  defaultProps: { heading: "Set up your accounts", intro: "", background: "cream", accounts: [], promptHeading: "Create your prompt", promptIntro: "", afterSteps: "" },
  render: (props) => <Wizard {...props} />,
};

const STORE = "starter-kit-setup";
const lines = (s: string) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);

function Wizard({ heading, intro, background, accounts, promptHeading, promptIntro, afterSteps }: SetupWizardProps) {
  const [d, setD] = useState<SetupDetails>(emptyDetails);
  const [errors, setErrors] = useState<Errors>({});
  const [prompt, setPrompt] = useState("");
  const [copied, setCopied] = useState<"" | "yes" | "manual">("");
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Remembers what was typed on this device only, so signing up for an account doesn't lose it
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(STORE) ?? "null"); if (s) setD({ ...emptyDetails, ...s }); } catch { /* start empty */ }
  }, []);

  const set = (patch: Partial<SetupDetails>) => {
    const next = { ...d, ...patch };
    setD(next); setPrompt(""); setCopied("");
    const bad = check(next);
    // Clear a message once it's fixed, and warn about a pasted key straight away
    setErrors((old) => Object.fromEntries(Object.entries(bad).filter(([k, m]) => k in old || m!.includes("secret key"))));
    const safe = Object.fromEntries(Object.entries(next).filter(([k]) => !bad[k as keyof SetupDetails]?.includes("secret key")));
    try { localStorage.setItem(STORE, JSON.stringify(safe)); } catch { /* not saved */ }
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = check(d);
    setErrors(bad);
    const keys = Object.keys(bad);
    if (keys.length) { formRef.current?.querySelector<HTMLElement>(keys.map((k) => `#setup-${k}`).join(","))?.focus(); return; }
    setPrompt(buildPrompt(d)); setCopied("");
    requestAnimationFrame(() => document.getElementById("your-prompt")?.scrollIntoView({ block: "start" }));
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); setCopied("yes"); }
    catch { promptRef.current?.focus(); promptRef.current?.select(); setCopied("manual"); }
  };

  const text = (k: "business" | "appName" | "email" | "github" | "repo" | "supabase" | "site" | "domain", label: string, hint: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`setup-${k}`}>{label}</Label>
      <Input id={`setup-${k}`} value={d[k]} onChange={(e) => set({ [k]: e.target.value })} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={!!errors[k]} aria-describedby={`setup-${k}-hint`} {...extra} />
      <p id={`setup-${k}-hint`} role={errors[k] ? "alert" : undefined} className={errors[k] ? "text-sm font-semibold text-red-700" : "text-sm text-muted-foreground"}>{errors[k] ?? hint}</p>
    </div>
  );

  const boxes: Record<AccountKey, ReactNode> = {
    claude: (
      <div className="space-y-1.5">
        <Label htmlFor="setup-computer">Your computer</Label>
        <NativeSelect id="setup-computer" value={d.computer} onChange={(e) => set({ computer: e.target.value as SetupDetails["computer"] })}>
          <option>Windows</option><option>Mac</option><option>Linux</option>
        </NativeSelect>
        <p className="text-sm text-muted-foreground">You need a computer for setup. After that, the CRM works on any phone or tablet.</p>
      </div>
    ),
    github: <>{text("github", "GitHub username", "The name you picked when you signed up.", { placeholder: "smithroofing" })}{text("repo", "Name for your copy of the code", "Any short name works.")}</>,
    supabase: text("supabase", "Project URL (optional)", "Only if you already made a project. Leave it blank and Claude will create one with you.", { placeholder: "https://….supabase.co" }),
    netlify: <>{text("site", "Address you'd like", d.site && !check({ ...d }).site ? `Your CRM will be at https://${d.site.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\.netlify\.app.*$/, "")}.netlify.app` : "Letters, numbers and dashes. You can add your own domain later.", { placeholder: "smith-roofing-crm" })}</>,
    resend: text("domain", "Your business domain (optional)", "The part after the @ in your business email. Leave it blank if you don't own one yet.", { placeholder: "smithroofing.com" }),
  };

  return (
    <Section bg={background} id="setup">
      <SectionHeading heading={heading} intro={intro} bg={background} />
      <form ref={formRef} onSubmit={create} noValidate className="mx-auto max-w-5xl space-y-6 text-card-foreground">
        <ol className="space-y-6">
          {accounts?.map((a, i) => (
            <li key={i} className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm md:grid-cols-[3fr_2fr] md:gap-10 md:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
                  <h3 className="text-2xl font-bold">{a.name}</h3>
                  <span className="rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">{a.cost}</span>
                </div>
                <p className="mt-3 text-muted-foreground">{a.purpose}</p>
                <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed">{lines(a.steps).map((s, n) => <li key={n}>{s}</li>)}</ol>
                <Button asChild variant="outline" className="mt-5"><a href={a.url} target="_blank" rel="noopener noreferrer">{a.linkLabel} <ExternalLink className="h-4 w-4" aria-hidden /><span className="sr-only">(opens a new tab)</span></a></Button>
              </div>
              <div className="space-y-5 self-start rounded-xl bg-secondary p-5 text-secondary-foreground">{boxes[a.key]}</div>
            </li>
          ))}
        </ol>

        <div className="rounded-2xl border bg-card p-6 shadow-sm md:p-8">
          <h3 className="text-2xl font-bold">{promptHeading}</h3>
          {promptIntro && <p className="mt-3 max-w-3xl text-muted-foreground">{promptIntro}</p>}
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {text("business", "Business name", "Shown on quotes and invoices.", { placeholder: "Smith Roofing", autoCapitalize: "words", autoComplete: "organization" })}
            {text("email", "Your email", "Used to create your CRM login.", { type: "email", autoComplete: "email" })}
            {text("appName", "Name for your CRM (optional)", "Shown in page titles and emails, like Smith Roofing CRM.", { autoCapitalize: "words" })}
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Also connect (optional)</legend>
              {([["stripe", "Stripe, to take card payments"], ["google", "Google Calendar, for appointments"]] as const).map(([k, label]) => (
                <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={d[k]} onChange={(e) => set({ [k]: e.target.checked })} /> {label}</label>
              ))}
            </fieldset>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full sm:w-auto"><WandSparkles className="h-5 w-5" aria-hidden /> Create my prompt</Button>
          {Object.keys(errors).length > 0 && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">Check the boxes marked in red above.</p>}
          <p className="mt-3 text-sm text-muted-foreground">What you type stays on this device. We never see it. Don&apos;t enter passwords or secret keys here.</p>
        </div>

        {prompt && (
          <div id="your-prompt" className="scroll-mt-20 rounded-2xl border-2 border-primary bg-card p-6 shadow-md md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-2xl font-bold">Your prompt is ready</h3>
              <Button type="button" onClick={copy}>{copied === "yes" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied === "yes" ? "Copied" : "Copy the prompt"}</Button>
            </div>
            <p aria-live="polite" className="mt-2 text-sm text-muted-foreground">{copied === "manual" ? "Your browser blocked copying. The text is selected, so press Ctrl+C or Cmd+C." : ""}</p>
            <textarea ref={promptRef} readOnly value={prompt} aria-label="Your setup prompt" className="mt-3 h-80 w-full rounded-lg border bg-white p-4 font-mono text-sm leading-relaxed text-foreground" />
            <h4 className="mt-6 text-lg font-bold">What to do with it</h4>
            <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">{lines(afterSteps).map((s, n) => <li key={n}>{s}</li>)}</ol>
          </div>
        )}
      </form>
    </Section>
  );
}
