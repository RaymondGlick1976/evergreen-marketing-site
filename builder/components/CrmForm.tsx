"use client";
import { useState, type FormEvent, type ReactNode } from "react";

/**
 * The quote form's <form>. It stays a Netlify form in the page HTML. When a CRM booking form id is set,
 * a submit goes to the CRM instead (customer + deal in the pipeline), then to the thank-you page.
 * If the CRM can't be reached, the same form is sent to Netlify as a backup so the lead isn't lost.
 */
export function CrmForm({
  formName,
  successUrl,
  crmUrl,
  crmFormId,
  editing,
  className,
  children,
}: {
  formName: string;
  successUrl: string;
  crmUrl: string;
  crmFormId: string;
  editing?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [sending, setSending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (editing) return e.preventDefault();
    if (!crmFormId || !crmUrl) return; // plain Netlify form
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("bot-field")) return;
    const get = (k: string) => String(f.get(k) || "").trim();
    const name = get("name");
    const [first, ...rest] = name.split(/\s+/);
    const service = get("service"), timeline = get("timeline"), message = get("message");
    const details = [service && `Service: ${service}`, timeline && `Timeline: ${timeline}`, message && `\n${message}`].filter(Boolean).join("\n");
    setSending(true);
    try {
      const res = await fetch(`${crmUrl.replace(/\/$/, "")}/api/booking-submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form_id: crmFormId,
          first_name: first || name,
          last_name: rest.join(" ") || "-",
          email: get("email"),
          phone: get("phone"),
          city: get("town"),
          service_details: `Website quote form (${window.location.pathname})\n${details}`,
          custom_answers: { service, timeline, page: window.location.pathname },
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      window.location.href = successUrl || "/thank-you/";
    } catch {
      // Backup: send it to Netlify Forms the normal way (lands on the same thank-you page)
      form.submit();
    }
  }

  return (
    <form name={formName} method="POST" action={successUrl} data-netlify="true" netlify-honeypot="bot-field" onSubmit={onSubmit} aria-busy={sending} className={className}>
      {children}
    </form>
  );
}
