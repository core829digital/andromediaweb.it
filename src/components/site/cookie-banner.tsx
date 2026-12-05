"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { CONSENT_OPEN_EVENT, readConsent, writeConsent } from "@/lib/consent";

/** Pulsante riutilizzabile (footer, pagina cookie) che riapre il banner. */
export function OpenConsentButton({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
      className={className}
    >
      {children}
    </button>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange?: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors",
        checked ? "bg-foreground" : "bg-muted-foreground/30",
        disabled && "cursor-default opacity-50",
        !disabled && "hover:bg-foreground/80"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-background shadow-sm transition-transform",
          checked && "translate-x-5"
        )}
      />
    </button>
  );
}

/**
 * Banner GDPR/ePrivacy: consenso a categorie, rifiuto semplice come
 * l'accettazione, preferenze modificabili in qualsiasi momento.
 * Storage tecnici (tema, sessione admin) sono sempre attivi e non
 * richiedono consenso; la misurazione di prima parte sì.
 */
export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const [measurement, setMeasurement] = useState(false);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
    const reopen = () => {
      setMeasurement(readConsent()?.measurement ?? false);
      setDetail(true);
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  if (!open) return null;

  const decide = (value: boolean) => {
    writeConsent(value);
    setOpen(false);
    setDetail(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Preferenze privacy e cookie"
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-2xl md:inset-x-8 md:bottom-6"
    >
      <div className="animate-in fade-in slide-in-from-bottom-4 overflow-hidden rounded-2xl border border-border bg-background/95 p-5 shadow-2xl backdrop-blur-md duration-300 motion-reduce:animate-none md:p-6">
        {!detail ? (
          <>
            <p className="micro-label">Privacy</p>
            <h2 className="mt-2 font-heading text-lg">Ti serviamo, non ti inseguiamo</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Su questo sito usiamo solo strumenti tecnici e —{" "}
              <strong className="font-medium text-foreground">solo con il tuo consenso</strong> —
              statistiche anonime di prima parte e Google Analytics per misurare traffico e
              contatti. Nessun cookie pubblicitario o di profilazione.
            </p>
            <p className="mt-2 text-xs text-muted-foreground/80">
              Maggiori informazioni:{" "}
              <Link href="/cookie" className="underline underline-offset-2 hover:text-foreground">
                Cookie policy
              </Link>{" "}
              ·{" "}
              <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-foreground">
                Privacy
              </Link>{" "}
              ·{" "}
              <Link href="/termini" className="underline underline-offset-2 hover:text-foreground">
                Termini
              </Link>
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => decide(true)}
                className="flex h-10 items-center rounded-full bg-foreground px-5 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground"
              >
                Accetta tutto
              </button>
              <button
                type="button"
                onClick={() => decide(false)}
                className="flex h-10 items-center rounded-full border border-border px-5 text-xs tracking-[0.02em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                Solo necessari
              </button>
              <button
                type="button"
                onClick={() => setDetail(true)}
                className="h-10 px-3 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
              >
                Personalizza
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="micro-label">Preferenze</p>
            <h2 className="mt-2 font-heading text-lg">Le tue scelte</h2>
            <div className="mt-4 divide-y divide-border rounded-xl border border-border">
              <div className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-medium">Tecnici e funzionali</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Preferenza tema chiaro/scuro e sessione dell&apos;area riservata.
                    Sempre attivi: sono necessari al funzionamento.
                  </p>
                </div>
                <Toggle checked disabled label="Tecnici sempre attivi" />
              </div>
              <div className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-medium">Misurazione</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Statistiche anonime di prima parte (pagine viste, click su sezioni e
                    CTA; senza cookie, cancellate dopo 90 giorni) e Google Analytics 4
                    (traffico e contatti ricevuti; imposta cookie di Google, senza segnali
                    pubblicitari né personalizzazione degli annunci).
                  </p>
                </div>
                <Toggle checked={measurement} onChange={() => setMeasurement(!measurement)} label="Consenso misurazione" />
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => decide(measurement)}
                className="flex h-10 items-center rounded-full bg-foreground px-5 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground"
              >
                Salva preferenze
              </button>
              <button
                type="button"
                onClick={() => setDetail(false)}
                className="h-10 px-3 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
              >
                Indietro
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
