"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Widget Cloudflare Turnstile (anti-bot) — script caricato solo quando serve,
 * render esplicito, cleanup al cambio pagina.
 *
 * La site key è pubblica (finisce nel DOM): la usiamo come fallback, così il
 * widget funziona anche senza variabili d'ambiente. Il segreto resta solo
 * lato server (AW_TURNSTILE_SECRET).
 */
const SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "0x4AAAAAAGGsWsmU93j0nwnB";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact" | "flexible";
          appearance?: "always" | "execute" | "interaction-only";
          language?: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      remove: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="challenges.cloudflare.com/turnstile"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("turnstile")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("turnstile"));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Dimensioni native del formato "normal" di Turnstile (rettangolo orizzontale). */
const NORMAL_W = 300;
const NORMAL_H = 65;

export function Turnstile({
  onToken,
  theme = "light",
  size = "normal",
  language = "it",
  resetSignal = 0,
  className,
  fit = false,
}: {
  onToken: (token: string) => void;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "compact" | "flexible";
  language?: string;
  /** Cambiando valore il widget viene resettato (nuovo token al prossimo invio). */
  resetSignal?: number;
  className?: string;
  /**
   * Banner orizzontale (65px di altezza) in proporzione con i campi che gli stanno accanto:
   * se il contenitore è largo almeno 300px usa il formato "flexible" (si allarga al 100%),
   * altrimenti il formato "normal" (300×65) ridotto in scala fino alla larghezza disponibile.
   * Con `fit` il parametro `size` viene ignorato.
   */
  fit?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  /** Larghezza del contenitore (solo con `fit`); null finché non è misurata. */
  const [width, setWidth] = useState<number | null>(null);
  const waiting = fit && width === null;
  const flexible = fit && width !== null && width >= NORMAL_W;
  const scale = fit && width !== null && width < NORMAL_W ? Math.max(0.1, width / NORMAL_W) : 1;
  const effectiveSize = fit ? (flexible ? "flexible" : "normal") : size;

  useEffect(() => {
    if (!fit) return;
    const el = outer.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  useEffect(() => {
    // con `fit` il widget parte solo dopo aver misurato il contenitore (evita un doppio render)
    if (waiting) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.turnstile) return;
        if (widgetId.current) return;
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: SITE_KEY,
          theme,
          size: effectiveSize,
          language,
          callback: (token) => onToken(token),
          "expired-callback": () => onToken(""),
          "error-callback": () => onToken(""),
        });
      })
      .catch(() => {
        // script bloccato (adblock/rete): il server decide comunque
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetId.current);
        } catch {
          /* no-op */
        }
        widgetId.current = null;
      }
    };
  }, [theme, effectiveSize, language, onToken, waiting]);

  useEffect(() => {
    if (!resetSignal || !widgetId.current || !window.turnstile) return;
    try {
      window.turnstile.reset(widgetId.current);
    } catch {
      /* no-op */
    }
    onToken("");
  }, [resetSignal, onToken]);

  if (fit) {
    return (
      <div
        ref={outer}
        className={className}
        style={{ width: "100%", height: Math.round(NORMAL_H * scale), overflow: "hidden" }}
      >
        <div
          ref={container}
          style={
            flexible
              ? { width: "100%", height: NORMAL_H }
              : { width: NORMAL_W, height: NORMAL_H, transform: `scale(${scale})`, transformOrigin: "left top" }
          }
        />
      </div>
    );
  }

  return <div ref={container} className={className} />;
}
