import type { Metadata } from "next";
import { ClientPortal } from "@/components/ClientPortal";
import { readSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = { title: "Client portal", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page() {
  const { name, email } = readSiteSettings().business;
  return <ClientPortal siteName={name} supportEmail={email} />;
}
