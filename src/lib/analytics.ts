/**
 * Google Analytics 4 — helper lato client.
 *
 * Regole di questo sito:
 *  - lo script di Google viene caricato SOLO se l'utente ha dato il consenso alla "Misurazione"
 *    (vedi components/site/google-analytics.tsx);
 *  - nessun segnale pubblicitario, nessuna personalizzazione degli annunci;
 *  - se l'ID non è configurato (NEXT_PUBLIC_GA_ID) o manca il consenso, ogni chiamata è un no-op.
 */

/** ID di misurazione GA4 (formato G-XXXXXXXXXX). Vuoto = Google Analytics disattivato. */
export const GA_ID = (process.env.NEXT_PUBLIC_GA_ID ?? "").trim();

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Eventi di conversione usati dal sito (nomi GA4 raccomandati). */
export type ConversionEvent = "generate_lead" | "newsletter_signup" | "cta_click";

/**
 * Invia un evento a GA4. Non fa nulla se GA non è attivo (ID mancante o consenso non dato):
 * `window.gtag` esiste solo dopo che il componente GoogleAnalytics ha caricato lo script.
 */
export function trackEvent(name: ConversionEvent, params: Record<string, string | number> = {}): void {
  try {
    if (!GA_ID || typeof window === "undefined" || typeof window.gtag !== "function") return;
    window.gtag("event", name, params);
  } catch {
    // mai bloccare la pagina per analytics
  }
}
