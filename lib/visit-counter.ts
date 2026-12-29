/**
 * Counts page visits for the Sites page in our CRM (Marketing > Sites). No cookie, and nothing about the visitor is kept.
 * The CRM only counts pages on this site's own address, so previews are ignored. The id is our account's public id.
 */
export const VISIT_COUNTER = {
  src: "https://crm.evergreenleadsmachine.com/js/visits.js",
  business: "ad0902fc-f8e2-4458-aeb9-63a387627bfb",
};
