import type { Metadata } from "next";
import "./globals.css";
import { SiteProvider } from "@/components/SiteContext";
import { DevEditLink } from "@/components/DevEditLink";
import { readSiteSettings } from "@/lib/site-settings";
import { siteUrl } from "@/lib/site-types";
import { fontsHref, themeCss } from "@/lib/themes";

export function generateMetadata(): Metadata {
  const site = readSiteSettings();
  return { metadataBase: new URL(siteUrl(site)), title: site.business.name };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const site = readSiteSettings();
  const fonts = fontsHref(site.theme);
  return (
    <html lang="en">
      <head>
        {fonts && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href={fonts} />
          </>
        )}
        <style dangerouslySetInnerHTML={{ __html: themeCss(site.theme) }} />
      </head>
      <body className="antialiased">
        <SiteProvider value={site}>
          {children}
          {process.env.NODE_ENV === "development" && <DevEditLink />}
        </SiteProvider>
      </body>
    </html>
  );
}
