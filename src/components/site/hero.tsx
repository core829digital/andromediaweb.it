import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { CallButton } from "@/components/call-button";
import type { HeroContent } from "@/lib/site-settings";

const HERO_DEFAULT: HeroContent = {
  microLabel: "Marketing Partner",
  titleA: "Digital Strategy",
  titleB: "Business Growth",
  subtitle:
    "Marketing digitale, sviluppo web e strategie di crescita per aziende che vogliono distinguersi, rafforzare la propria presenza online e generare nuove opportunità di business.",
  ctaPrimary: { label: "Parliamone", href: "/contatti" },
  ctaSecondary: { label: "Esplora i servizi", href: "/servizi" },
};

/**
 * Hero centrale in stile SaaS (stesso impianto della landing ecommerce):
 * etichetta a pillola, titolo su due righe (la seconda in grigio), descrizione e CTA al centro.
 * Animazioni solo CSS (`aw-rise` / `aw-fade-up`): nessun JavaScript per l'ingresso, LCP invariato.
 */
export function Hero({ content }: { content?: HeroContent }) {
  const c = content ?? HERO_DEFAULT;

  return (
    <section className="relative flex min-h-svh flex-col overflow-hidden bg-background">
      {/* alone morbido */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[540px] w-[540px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,oklch(0_0_0/6%),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-5 pb-16 pt-32 text-center md:px-8">
        {c.microLabel ? (
          <p
            className="aw-fade-up mb-8 inline-flex max-w-full items-center gap-2.5 rounded-full border border-border bg-background/60 py-1.5 pl-3 pr-4 backdrop-blur"
            style={{ "--aw-delay": "0.15s", "--aw-y": "14px" } as CSSProperties}
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em]">{c.microLabel}</span>
          </p>
        ) : null}

        <h1 className="font-heading text-[11.5vw] leading-[0.95] tracking-tight sm:text-[3.6rem] md:text-[4.8rem] lg:text-[6rem]">
          <span className="block overflow-hidden pb-[0.18em] -mb-[0.18em]">
            <span className="aw-rise block" style={{ "--aw-delay": "0.35s" } as CSSProperties}>
              {c.titleA}
            </span>
          </span>
          <span className="block overflow-hidden pb-[0.18em] -mb-[0.18em]">
            <span className="aw-rise block text-muted-foreground" style={{ "--aw-delay": "0.5s" } as CSSProperties}>
              {c.titleB}
            </span>
          </span>
        </h1>

        <p
          className="aw-fade-up mt-8 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg"
          style={{ "--aw-delay": "0.85s", "--aw-y": "18px" } as CSSProperties}
        >
          {c.subtitle}
        </p>

        <div
          className="aw-fade-up mt-10 flex flex-col items-center gap-3 sm:flex-row"
          style={{ "--aw-delay": "1s", "--aw-y": "18px" } as CSSProperties}
        >
          <CallButton label={c.ctaPrimary.label} href={c.ctaPrimary.href} />
          <Link
            href={c.ctaSecondary.href}
            className="group flex h-12 items-center justify-center gap-3 whitespace-nowrap rounded-full border border-border px-7 font-sans text-xs tracking-[0.02em] transition-all duration-300 hover:border-foreground"
          >
            {c.ctaSecondary.label}
            <Icon
              name="arrow-right"
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
