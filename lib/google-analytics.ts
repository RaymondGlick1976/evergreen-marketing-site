/** Evergreen's Google Analytics measurement ID (Homestead Cabinet Design account). Blank = no Google Analytics on the site. */
export const GA_MEASUREMENT_ID = "G-V4Y2RRZZNM";

/** AuditForm sets this when a new request is saved; the next page load counts it once and clears it. Apart from the Meta Pixel's own mark, so either can be turned off. */
export const GA_AUDIT_LEAD_KEY = "audit-lead-ga";

/**
 * Script for <head>: Google's tag, for visits and new audit requests, with its advertising features off.
 * It runs only on the live site, and not for browsers that ask not to be tracked (Global Privacy Control).
 * The previous page's address is sent without its query, because the page after checkout has the order in it.
 */
export function googleAnalyticsScript(id: string, siteUrl: string): string {
  if (!id) return "";
  if (!/^G-[A-Z0-9]{6,15}$/.test(id)) throw new Error(`GA_MEASUREMENT_ID should look like G-XXXXXXXXXX, got "${id}"`);
  const host = new URL(siteUrl).hostname.replace(/^www\./, "");
  return `if(location.hostname.replace(/^www\\./,'')===${JSON.stringify(host)}&&!navigator.globalPrivacyControl){
window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
gtag('js',new Date());
gtag('config','${id}',{allow_google_signals:false,allow_ad_personalization_signals:false,page_referrer:document.referrer.split('?')[0]});
try{if(sessionStorage.getItem('${GA_AUDIT_LEAD_KEY}')){sessionStorage.removeItem('${GA_AUDIT_LEAD_KEY}');gtag('event','generate_lead',{lead_source:'Free audit'})}}catch(e){}
(function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${id}';document.head.appendChild(s)})();
}`;
}
