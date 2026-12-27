/** Evergreen's Meta Pixel ID (digits only, from Meta Events Manager). Blank = no Meta tracking on the site. */
export const META_PIXEL_ID = "2686760141793409";

/** AuditForm sets this when a new request is saved; the next page load counts it once and clears it. */
export const AUDIT_LEAD_KEY = "audit-lead";

/**
 * Script for <head>: Meta's base code, limited to page views and new audit requests.
 * It runs only on the live site, so previews and local copies never reach the ad reports.
 */
export function metaPixelScript(id: string, siteUrl: string): string {
  if (!id) return "";
  if (!/^\d{10,20}$/.test(id)) throw new Error(`META_PIXEL_ID should be digits only, got "${id}"`);
  const host = new URL(siteUrl).hostname.replace(/^www\./, "");
  return `if(location.hostname.replace(/^www\\./,'')===${JSON.stringify(host)}){
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('set','autoConfig',false,'${id}');
fbq('init','${id}');
fbq('track','PageView');
try{if(sessionStorage.getItem('${AUDIT_LEAD_KEY}')){sessionStorage.removeItem('${AUDIT_LEAD_KEY}');fbq('track','Lead',{content_name:'Free audit'})}}catch(e){}
}`;
}
