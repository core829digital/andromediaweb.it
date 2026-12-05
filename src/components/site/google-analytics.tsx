"use client";

import { useEffect } from "react";
import { GA_ID } from "@/lib/analytics";
import { canMeasure, CONSENT_EVENT } from "@/lib/consent";

const SCRIPT_ID = "aw-ga4";

/**
 * Carica Google Analytics 4 solo dopo il consenso alla "Misurazione" e lo disattiva
 * se l'utente lo revoca (Preferenze cookie nel footer).
 * - nessun cookie né richiesta verso Google prima del consenso;
 * - segnali pubblicitari e personalizzazione annunci disattivati;
 * - il tracciamento delle pagine (anche nelle navigazioni interne) è gestito da GA4
 *   con la misurazione avanzata attiva di default.
 */
export function GoogleAnalytics() {
  useEffect(() => {
    if (!GA_ID) return;

    const disableKey = `ga-disable-${GA_ID}`;
    const w = window as unknown as Record<string, unknown>;

    const enable = () => {
      w[disableKey] = false;
      if (document.getElementById(SCRIPT_ID)) {
        window.gtag?.("consent", "update", { analytics_storage: "granted" });
        return;
      }
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // gtag.js legge gli `arguments` originali, non un array
        // eslint-disable-next-line prefer-rest-params
        (window.dataLayer as unknown[]).push(arguments);
      };
      window.gtag("consent", "default", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "granted",
      });
      window.gtag("js", new Date());
      window.gtag("config", GA_ID, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
      document.head.appendChild(script);
    };

    const disable = () => {
      w[disableKey] = true;
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
    };

    const sync = () => (canMeasure() ? enable() : disable());
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  return null;
}
