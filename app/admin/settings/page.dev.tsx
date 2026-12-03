import { SettingsEditor } from "@/components/SettingsEditor";
import { readSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "Site settings | Editor", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return <SettingsEditor initial={readSiteSettings()} />;
}
