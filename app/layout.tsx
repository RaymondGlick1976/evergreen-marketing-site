import type { Metadata } from "next";
import "./globals.css";
import { SiteProvider } from "@/components/SiteContext";
import { DevEditLink } from "@/components/DevEditLink";
import { GA_MEASUREMENT_ID, googleAnalyticsScript } from "@/lib/google-analytics";
import { META_PIXEL_ID, metaPixelScript } from "@/lib/meta-pixel";
import { readSiteSettings } from "@/lib/site-settings";
import { VISIT_COUNTER } from "@/lib/visit-counter";
import { siteUrl } from "@/lib/site-types";
import { fontsHref, themeCss } from "@/lib/themes";

export function generateMetadata(): Metadata {
  const site = readSiteSettings();
  return { metadataBase: new URL(siteUrl(site)), title: site.business.name };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const site = readSiteSettings();
  const fonts = fontsHref(site.theme);
  const pixel = metaPixelScript(META_PIXEL_ID, siteUrl(site));
  const analytics = googleAnalyticsScript(GA_MEASUREMENT_ID, siteUrl(site));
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
        {process.env.NODE_ENV === "production" && <script src={VISIT_COUNTER.src} data-business={VISIT_COUNTER.business} defer />}
        {analytics && <script dangerouslySetInnerHTML={{ __html: analytics }} />}
        {pixel && <script dangerouslySetInnerHTML={{ __html: pixel }} />}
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
