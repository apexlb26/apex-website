"use client";

import { useEffect, useState } from "react";
import { CONSENT_REOPEN, readConsent, setConsent } from "@/shared/analytics";

/**
 * The consent banner.
 *
 * Shown only to somebody who has not answered yet: asking again on every visit is how a
 * banner gets dismissed without being read, and the answer is already stored.
 *
 * Accepting and declining are the same size and the same weight. A decline button styled
 * to be missed is the thing consent rules exist to stop, and it would make the record
 * worthless anyway — measurement built on a choice nobody meant is noise with a number
 * attached.
 */
export default function AP_CookieBanner() {
  const [asking, setAsking] = useState(false);

  // Read after mount: the server has no cookie jar, and rendering the banner during SSR
  // would flash it at everybody who has already answered.
  useEffect(() => {
    setAsking(readConsent() === null);
    // And again whenever somebody asks for it from the footer: a choice you cannot change
    // is not one you were really given.
    const reopen = () => setAsking(true);
    window.addEventListener(CONSENT_REOPEN, reopen);
    return () => window.removeEventListener(CONSENT_REOPEN, reopen);
  }, []);

  if (!asking) return null;

  const answer = (choice: "granted" | "denied") => {
    setConsent(choice);
    setAsking(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookies"
      className="fixed inset-x-0 bottom-0 z-[200] px-4 pb-4"
    >
      <div className="mx-auto flex max-w-[840px] flex-col gap-3 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:gap-4 sm:p-5">
        <p className="flex-1 text-[12.5px] leading-[1.7] text-hx-copy">
          We use cookies to understand how this site is used and to measure our campaigns. Analytics and advertising
          cookies stay off until you accept.
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="button button-ghost" onClick={() => answer("denied")}>
            Decline
          </button>
          <button type="button" className="button button-primary" onClick={() => answer("granted")}>
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
