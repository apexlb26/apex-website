"use client";

import { CONSENT_REOPEN } from "@/shared/analytics";

/**
 * The way back into the choice.
 *
 * Consent that cannot be withdrawn is not consent, and a banner that only ever appears
 * once leaves somebody who accepted in a hurry with nowhere to go. It sits with the legal
 * links because that is where people look for it.
 */
export default function AP_CookiePreferences({ label = "Cookies" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CONSENT_REOPEN))}
      className="text-[10.5px] text-hx-muted transition-colors duration-150 hover:text-hx-cyanInk"
    >
      {label}
    </button>
  );
}
