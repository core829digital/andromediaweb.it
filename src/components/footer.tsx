"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { LogoWordmark } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { OpenConsentButton } from "@/components/site/cookie-banner";
import { Turnstile } from "@/components/turnstile";
import { trackEvent } from "@/lib/analytics";
import { site } from "@/lib/site-data";
import type { SiteGlobal } from "@/lib/site-settings";

const legalLinks = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/cookie", label: "Cookie" },
  { href: "/termini", label: "Termini di servizio" },
];

const linkGroups = [
  {
    title: "Sitemap",
    links: [
      { href: "/", label: "Home" },
      { href: "/servizi", label: "Servizi" },
      { href: "/portfolio", label: "Lavori" },
      { href: "/blog", label: "Blog" },
      { href: "/contatti", label: "Contatti" },
    ],
  },
];

export function Footer({ info }: { info?: SiteGlobal }) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [sending, setSending] = useState(false);
  const [signupError, setSignupError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);

  /* Il widget Turnstile segue il tema del sito (classe .dark su <html>), non solo quello del sistema. */
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.classList.contains("dark"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return;
    setSending(true);
    setSignupError("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Errore di iscrizione.");
      trackEvent("newsletter_signup", { form: "footer" });
      setSubscribed(true);
    } catch (err) {
      setSignupError(err instanceof Error ? err.message : "Errore di iscrizione.");
      setResetKey((k) => k + 1);
    } finally {
      setSending(false);
    }
  }

  const brandName = info?.name ?? site.name;
  const contactEmail = info?.email ?? site.contact.email;
  const contactPhone = info?.phone ?? site.contact.phone;
  const phoneHref = info?.phone ? `tel:${info.phone.replace(/[^\d+]/g, "")}` : site.contact.phoneHref;
  const socials = info?.socials?.length ? info.socials : site.socials;

  return (
    <footer className="relative mt-14 bg-background">
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <LogoWordmark className="h-auto w-[130px] max-w-full object-contain sm:w-[144px] md:w-[158px]" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Design, tecnologia e marketing creano l'esperienza del brand,
              per promuovere la vostra attività nel mondo digitale.
            </p>
            <LanguageSwitcher />
          </div>

          {/* Sitemap */}
          <div className="space-y-3">
            <p className="micro-label">Sitemap</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 md:grid-cols-1">
              {linkGroups[0].links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              {legalLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <OpenConsentButton className="text-xs text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground">
                  Preferenze cookie
                </OpenConsentButton>
              </li>
            </ul>
          </div>

          {/* Contatti */}
          <div className="space-y-3">
            <p className="micro-label">Contatti</p>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2.5">
                <Icon name="mail" size={13} />
                <a href={`mailto:${contactEmail}`} className="hover:text-foreground">
                  {contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="phone" size={13} />
                <a href={phoneHref} className="hover:text-foreground">
                  {contactPhone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Icon name="pin" size={13} className="mt-0.5 shrink-0" />
                <span>{site.legal.legalAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="node" size={13} />
                <span>P. IVA {site.legal.piva}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="clock" size={13} />
                {site.contact.hours}
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="space-y-3">
            <p className="micro-label">Newsletter</p>
            {subscribed ? (
              <p className="flex items-center gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-foreground">
                <Icon name="check" size={13} /> Iscrizione avvenuta
              </p>
            ) : (
              <form className="space-y-2" onSubmit={subscribe}>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="la-tua@email.it"
                    className="h-9 w-full rounded-lg border border-border bg-transparent px-3 text-xs outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground"
                  />
                  <button
                    type="submit"
                    aria-label="Iscriviti"
                    disabled={sending}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors hover:bg-muted-foreground disabled:opacity-50"
                  >
                    <Icon name={sending ? "clock" : "arrow-right"} size={14} />
                  </button>
                </div>
                {/* honeypot anti-spam */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value=""
                  onChange={() => {}}
                  className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
                />
                <Turnstile
                  fit
                  theme={dark ? "dark" : "light"}
                  language="it"
                  onToken={setTurnstileToken}
                  resetSignal={resetKey}
                />
                <p className="text-[9px] leading-relaxed text-muted-foreground/70">
                  Iscrivendoti accetti la{" "}
                  <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-foreground">
                    Privacy Policy
                  </Link>
                  .
                </p>
                {signupError && <p className="text-[10px] text-muted-foreground">{signupError}</p>}
              </form>
            )}
            <p className="text-[10px] text-muted-foreground/70">
              Un segnale spaziale, ogni tanto. Zero spam.
            </p>
            <div className="flex gap-2 pt-1">
              {socials.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground hover:text-foreground"
                >
                  <Icon name={s.icon as IconName} size={15} />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex justify-center py-4 font-sans text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          <p>
            © {year ?? 2026} {brandName} — P. IVA: {site.legal.piva}
          </p>
        </div>
      </div>
    </footer>
  );
}
