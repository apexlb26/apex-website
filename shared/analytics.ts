/**
 * Google Tag Manager and Google Consent Mode v2.
 *
 * The container is loaded on every page and decides for itself what to fire; this file
 * is only the two things the site owes it — a consent state it can read, and events that
 * say what actually happened.
 *
 * Nothing here sends personal information. The events are bare names: what a signup or a
 * lead *is* belongs to the person who filled the form, and marketing needs to know that
 * one happened, not who it was.
 */

export const GTM_ID = "GTM-5CJWTQ67";

/** Where the visitor's choice is kept, and for how long. */
export const CONSENT_COOKIE = "apex_consent";
const CONSENT_MONTHS = 6;

export type ConsentChoice = "granted" | "denied";

/** Fired by the footer link to bring the banner back so a choice can be changed. */
export const CONSENT_REOPEN = "apex:consent-reopen";

/** The four categories the marketing team configures against, all off until asked. */
export const CONSENT_KEYS = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"] as const;

type DataLayerRecord = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: DataLayerRecord[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * The consent bootstrap, as source for an inline script.
 *
 * It has to run before the container does — a default set after GTM has started is a
 * default that arrived too late to hold anything back — so it is inlined in the document
 * head rather than imported. `wait_for_update` gives a visitor who is about to accept a
 * moment to do so before tags decide they were denied.
 */
export const consentBootstrap = `
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = window.gtag || gtag;
var m = document.cookie.match(/(?:^|; )${CONSENT_COOKIE}=([^;]*)/);
var granted = m ? decodeURIComponent(m[1]) === 'granted' : false;
gtag('consent','default',{
  'analytics_storage':'denied',
  'ad_storage':'denied',
  'ad_user_data':'denied',
  'ad_personalization':'denied',
  'functionality_storage':'granted',
  'security_storage':'granted',
  'wait_for_update':500
});
if (granted) {
  gtag('consent','update',{
    'analytics_storage':'granted',
    'ad_storage':'granted',
    'ad_user_data':'granted',
    'ad_personalization':'granted'
  });
}
`.trim();

/** What the visitor last chose, or null if they have not been asked yet. */
export function readConsent(): ConsentChoice | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1] ?? "") : "";
  return value === "granted" || value === "denied" ? value : null;
}

/**
 * Record a choice and tell Google about it in the same breath.
 *
 * Both halves matter: the cookie is what the next page load reads, and the update is what
 * the tags already on this page are waiting for. Storing without updating would leave a
 * visitor who accepted untracked until they navigated.
 */
export function setConsent(choice: ConsentChoice) {
  if (typeof document === "undefined") return;
  const expires = new Date();
  expires.setMonth(expires.getMonth() + CONSENT_MONTHS);
  document.cookie = `${CONSENT_COOKIE}=${choice}; path=/; max-age=${60 * 60 * 24 * 30 * CONSENT_MONTHS}; samesite=lax${
    location.protocol === "https:" ? "; secure" : ""
  }`;

  const update = Object.fromEntries(CONSENT_KEYS.map((key) => [key, choice]));
  window.gtag?.("consent", "update", update);
}

/**
 * Announce that something happened, once.
 *
 * Called at the point a submission is *confirmed* — never on a click, never on a failed
 * attempt — because an event fired when somebody pressed a button measures intent and
 * gets read as a result.
 */
export function trackEvent(event: string) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event });
}
