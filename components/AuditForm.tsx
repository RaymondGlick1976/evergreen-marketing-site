"use client";
import { useRef, useState, type FormEvent } from "react";
import { Loader2, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GA_AUDIT_LEAD_KEY } from "@/lib/google-analytics";
import { AUDIT_LEAD_KEY } from "@/lib/meta-pixel";

type Listing = { placeId: string; name: string; address: string; website: string; phone: string };
/** ask = typing a name · pick = choosing a listing · manual = no listing, so ask for town and website */
type Step = "ask" | "pick" | "manual";

const AD_KEYS = ["fbclid", "gclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const NONE = "none";

/** Free audit form. Picking the Google listing makes sure the right business is audited. */
export function AuditForm({ submitLabel, successUrl, consentLabel, privacyNote, email, editing }: { submitLabel: string; successUrl: string; consentLabel: string; privacyNote: string; email: string; editing?: boolean }) {
  const [step, setStep] = useState<Step>("ask");
  const [listings, setListings] = useState<Listing[]>([]);
  const [choice, setChoice] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"" | "search" | "send">("");
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const searched = useRef("");
  const listingInput = useRef<HTMLInputElement>(null);

  async function search(): Promise<void> {
    const q = listingInput.current?.value.trim() ?? "";
    if (q.length < 3 || q === searched.current) return;
    searched.current = q;
    setBusy("search");
    setError("");
    setChoice("");
    try {
      const res = await fetch(`/api/audit-listing?q=${encodeURIComponent(q)}`);
      const found: Listing[] = res.ok ? (await res.json()).listings : [];
      if (searched.current !== q) return; // a newer search has started
      setListings(found);
      setStep(found.length ? "pick" : "manual");
      setNote(!res.ok ? "Tell us where you are so we audit the right business." : found.length ? "" : "We couldn't find that on Google. Add your town and we'll look for it ourselves.");
    } catch {
      if (searched.current !== q) return;
      setStep("manual");
      setNote("Tell us where you are so we audit the right business.");
    } finally {
      if (searched.current === q) setBusy("");
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editing || busy) return;
    if (step === "ask") return search();
    if (step === "pick" && !choice) return setError("Please choose your business from the list.");
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const picked = step === "pick" ? listings.find((l) => l.placeId === choice) : undefined;
    const params = new URLSearchParams(window.location.search);
    setBusy("send");
    setError("");
    setDuplicate(false);
    try {
      const res = await fetch("/api/audit-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business: get("business"),
          listing: picked?.name ?? get("listing"),
          placeId: picked?.placeId ?? "",
          address: picked?.address ?? "",
          phone: picked?.phone ?? "",
          website: picked?.website ?? get("website"),
          town: picked ? "" : get("town"),
          email: get("email"),
          marketing: f.get("marketing") === "on",
          company_fax: get("company_fax"),
          ad: Object.fromEntries(AD_KEYS.flatMap((k) => (params.get(k) ? [[k, params.get(k)]] : []))),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        // Counted on the next page: an event sent while leaving this one can get lost
        try {
          if (!get("company_fax")) for (const key of [AUDIT_LEAD_KEY, GA_AUDIT_LEAD_KEY]) sessionStorage.setItem(key, "1");
        } catch {} // storage blocked: the request is still saved, it just isn't counted
        window.location.href = successUrl;
        return;
      }
      if (body.result === "duplicate") setDuplicate(true);
      else if (res.status === 400 && body.error) setError(body.error);
      else throw new Error();
    } catch {
      setError(`Something went wrong and your request was not sent. Please try again, or email ${email}.`);
    }
    setBusy("");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" aria-busy={!!busy}>
      <p className="hidden" aria-hidden="true">
        <label>
          Leave this empty <input name="company_fax" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="audit-business">Business name</Label>
        <Input id="audit-business" name="business" required maxLength={120} autoComplete="organization" className="text-base" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="audit-listing">Google Business Profile name</Label>
        <div className="flex gap-2">
          <Input
            ref={listingInput}
            id="audit-listing"
            name="listing"
            required
            minLength={3}
            maxLength={150}
            autoComplete="off"
            placeholder="Name and town"
            className="text-base"
            onBlur={() => !editing && search()}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              search();
            }}
          />
          <Button type="button" variant="outline" className="shrink-0 px-4" onClick={() => search()} disabled={!!busy}>
            {busy === "search" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />} Find
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground empty:hidden">{busy === "search" ? "Looking on Google…" : note}</p>
      </div>

      {step === "pick" && (
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-sm font-semibold">Which one is yours?</legend>
          {listings.map((l) => (
            <label key={l.placeId} className="flex cursor-pointer items-start gap-3 rounded-md border border-input px-3 py-2.5 has-[:checked]:border-primary has-[:checked]:bg-secondary">
              <input type="radio" name="choice" value={l.placeId} checked={choice === l.placeId} onChange={() => { setChoice(l.placeId); setError(""); }} className="mt-1 h-4 w-4 shrink-0 accent-[var(--primary)]" />
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">{l.name}</span>
                <span className="flex items-start gap-1 text-muted-foreground">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {l.address || "No street address shown"}
                </span>
              </span>
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-3 rounded-md border border-input px-3 py-2.5 text-sm font-semibold">
            <input type="radio" name="choice" value={NONE} checked={false} onChange={() => { setStep("manual"); setNote("Add your town and we'll look for it ourselves."); setError(""); }} className="h-4 w-4 shrink-0 accent-[var(--primary)]" />
            None of these
          </label>
        </fieldset>
      )}

      {step === "manual" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="audit-town">Town and state</Label>
            <Input id="audit-town" name="town" required maxLength={120} autoComplete="off" className="text-base" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-website">Website (if you have one)</Label>
            <Input id="audit-website" name="website" maxLength={300} inputMode="url" autoComplete="url" className="text-base" />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="audit-email">Email</Label>
        <Input id="audit-email" name="email" type="email" required maxLength={254} autoComplete="email" className="text-base" />
        <p className="text-sm text-muted-foreground">We'll email your audit to this address.</p>
      </div>
      {consentLabel && (
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" name="marketing" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]" />
          <span>{consentLabel}</span>
        </label>
      )}

      <div role="alert">
        {error && <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900">{error}</p>}
        {duplicate && (
          <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
            This business has already had its free audit. Email <a className="font-semibold underline" href={`mailto:${email}`}>{email}</a> if you think that&apos;s wrong.
          </p>
        )}
      </div>
      <Button type="submit" size="lg" className="h-14 w-full text-base font-bold uppercase tracking-wide" disabled={!!busy}>
        {busy === "send" ? "Sending…" : submitLabel}
      </Button>
      {privacyNote && (
        <p className="text-xs text-muted-foreground">
          {privacyNote} <a href="/privacy/" className="underline">Privacy</a>
        </p>
      )}
      <noscript>
        <p className="text-sm">This form needs JavaScript. You can email {email} instead.</p>
      </noscript>
    </form>
  );
}
