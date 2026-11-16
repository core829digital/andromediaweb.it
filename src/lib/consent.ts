/**
 * Stato del consenso privacy/cookie (solo lato client).
 * Persistito in localStorage: il consenso è una scelta dell'utente, non un
 * dato che deve viaggiare verso il server — qui non c'è nulla da firmare.
 */

export interface AwConsent {
  necessary: true;
  /** Statistiche di prima parte (visualizzazioni e click). */
  measurement: boolean;
  /** Timestamp della scelta, per audit futuri. */
  ts: number;
}

export const CONSENT_KEY = "aw-cookie-consent";
export const CONSENT_EVENT = "aw-consent-changed";
export const CONSENT_OPEN_EVENT = "aw-cookie-open";

/** Legge il consenso salvato, o null se l'utente non ha ancora scelto. */
export function readConsent(): AwConsent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AwConsent>;
    if (typeof parsed.measurement !== "boolean") return null;
    return { necessary: true, measurement: parsed.measurement, ts: parsed.ts ?? 0 };
  } catch {
    return null;
  }
}

/** Salva la scelta e notifica la pagina (tracker compreso). */
export function writeConsent(measurement: boolean): AwConsent {
  const consent: AwConsent = { necessary: true, measurement, ts: Date.now() };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // navigazione privata ecc.: il banner riapparirà alla prossima visita
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: consent }));
  return consent;
}

/** True solo se l'utente ha acconsento alla misurazione. */
export function canMeasure(): boolean {
  return readConsent()?.measurement === true;
}
