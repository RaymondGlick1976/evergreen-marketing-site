"use client";
import { useState, type FormEvent } from "react";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAdClick } from "@/builder/lib/ad-click";

export type LeadFormProps = {
  crmUrl: string;
  crmFormId: string;
  successUrl: string;
  submitLabel: string;
  privacyNote: string;
  phone: string;
  needLabel: string;
  needOptions: { label: string }[];
  sizeLabel: string;
  townLabel: string;
  askTimeline: "yes" | "no";
  messageLabel: string;
  editing?: boolean;
};

const TIMELINES = ["As soon as possible", "In the next month", "In 1 to 3 months", "Just getting prices"];

/**
 * An ad landing page's form. It goes straight to the CRM booking form in `crmFormId`, whose "Used On"
 * setting says which ad the lead counts for. If it can't be sent, the visitor is told and given the phone number.
 */
export function LeadForm({ crmUrl, crmFormId, successUrl, submitLabel, privacyNote, phone, needLabel, needOptions, sizeLabel, townLabel, askTimeline, messageLabel, editing }: LeadFormProps) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const tel = phone.replace(/[^0-9+]/g, "");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editing || sending) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) || "").trim();
    if (get("website")) return; // people never see this box
    const [first, ...rest] = get("name").split(/\s+/);
    const answers = [
      [needLabel, get("need")],
      [sizeLabel, get("size")],
      [townLabel, get("town")],
      ["When do you need it?", get("timeline")],
      [messageLabel, get("message")],
    ].filter(([, v]) => v);
    setError("");
    setSending(true);
    try {
      if (!crmUrl || !crmFormId) throw new Error("no form");
      const res = await fetch(`${crmUrl.replace(/\/$/, "")}/api/booking-submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form_id: crmFormId,
          first_name: first,
          last_name: rest.join(" ") || "-",
          email: get("email"),
          phone: get("phone"),
          city: get("town"),
          service_details: answers.map(([q, a]) => `${q} ${a}`).join("\n"),
          tracking: getAdClick(),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      window.location.href = successUrl || "/thank-you/";
    } catch {
      setSending(false);
      setError("Sorry, that didn't go through. Please try again, or call us and we'll take it over the phone:");
    }
  }

  const field = "h-12 text-base"; // 16px text, so iPhones don't zoom in on the box
  return (
    <form onSubmit={onSubmit} aria-busy={sending} className="space-y-4">
      <p className="hidden" aria-hidden="true">
        <label>
          Leave this empty: <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="lead-need">{needLabel}</Label>
        <NativeSelect id="lead-need" name="need" required defaultValue="" className={field}>
          <option value="" disabled>
            Choose one
          </option>
          {needOptions?.map((o, i) => (
            <option key={i} value={o.label}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lead-name">Your name</Label>
        <Input id="lead-name" name="name" required autoComplete="name" className={field} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="lead-phone">Phone</Label>
          <Input id="lead-phone" name="phone" type="tel" required autoComplete="tel" className={field} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lead-email">Email</Label>
          <Input id="lead-email" name="email" type="email" required autoComplete="email" className={field} />
        </div>
      </div>
      <div className={sizeLabel ? "grid gap-4 sm:grid-cols-2" : ""}>
        {sizeLabel && (
          <div className="space-y-1.5">
            <Label htmlFor="lead-size">{sizeLabel}</Label>
            <Input id="lead-size" name="size" placeholder="Best guess is fine" className={field} />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="lead-town">{townLabel}</Label>
          <Input id="lead-town" name="town" required autoComplete="address-level2" className={field} />
        </div>
      </div>
      {askTimeline === "yes" && (
        <div className="space-y-1.5">
          <Label htmlFor="lead-timeline">When do you need it?</Label>
          <NativeSelect id="lead-timeline" name="timeline" required defaultValue="" className={field}>
            <option value="" disabled>
              Choose one
            </option>
            {TIMELINES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      {messageLabel && (
        <div className="space-y-1.5">
          <Label htmlFor="lead-message">{messageLabel}</Label>
          <Textarea id="lead-message" name="message" className="min-h-20 text-base" />
        </div>
      )}
      <Button type="submit" size="lg" disabled={sending} className="h-14 w-full text-lg font-bold">
        {sending && <Loader2 className="h-5 w-5 animate-spin" />}
        {sending ? "Sending..." : submitLabel}
      </Button>
      {error && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}{" "}
          <a href={`tel:${tel}`} className="font-bold underline">
            {phone}
          </a>
        </p>
      )}
      {privacyNote && (
        <p className="flex items-start justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" /> {privacyNote}
        </p>
      )}
    </form>
  );
}
