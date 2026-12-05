"use client";

import { useEffect } from "react";
import { canMeasure, CONSENT_EVENT } from "@/lib/consent";
import { trackEvent } from "@/lib/analytics";

/**
 * Tracker analytics leggero e rispettoso della privacy:
 * - registra views (per carica pagina + navigazioni soft)
 * - registra click su CTA (data-track) e per sezione (section[id])
 * - invia via sendBeacon a /api/events, che firma e inoltra a Convex
 * - attivo SOLO dopo il consenso alla misurazione (banner GDPR);
 *   nessun cookie, nessun fingerprinting, nessun dato di terze parti.
 */
export function Tracker() {
  useEffect(() => {
    const sentViews = new Set<string>();

    const send = (payload: Record<string, unknown>) => {
      try {
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        if (!navigator.sendBeacon?.("/api/events", blob)) {
          void fetch("/api/events", { method: "POST", body: blob, keepalive: true });
        }
      } catch {
        // mai bloccare la pagina per analytics
      }
    };

    const trackView = (path: string) => {
      if (!canMeasure() || sentViews.has(path)) return;
      sentViews.add(path);
      send({ type: "view", path, ref: document.referrer || undefined });
    };

    trackView(window.location.pathname);

    // se il consenso arriva a metà sessione, registra la vista corrente
    const onConsent = () => trackView(window.location.pathname);
    window.addEventListener(CONSENT_EVENT, onConsent);

    // navigazioni soft (pushState/replaceState/popstate)
    const wrap = (name: "pushState" | "replaceState") => {
      const orig = history[name];
      history[name] = function (...args: Parameters<typeof history.pushState>) {
        orig.apply(history, args);
        trackView(window.location.pathname);
      };
    };
    wrap("pushState");
    wrap("replaceState");
    const onPop = () => trackView(window.location.pathname);
    window.addEventListener("popstate", onPop);

    const onClick = (e: MouseEvent) => {
      if (!canMeasure()) return;
      const target = e.target as HTMLElement | null;
      if (!target?.closest) return;
      const tracked = target.closest("[data-track]");
      const section = target.closest("section[id]");
      const label =
        tracked?.getAttribute("data-track") ??
        (section?.id ? section.id : null) ??
        undefined;
      send({ type: "click", path: window.location.pathname, label });
      // le CTA marcate con data-track diventano anche conversioni/eventi in GA4
      const cta = tracked?.getAttribute("data-track");
      if (cta) trackEvent("cta_click", { label: cta, page: window.location.pathname });
    };
    document.addEventListener("click", onClick);

    return () => {
      window.removeEventListener(CONSENT_EVENT, onConsent);
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
