# Andromedia Web — andromediaweb.it

Sito ufficiale di **Andromedia Web** ("The future is now"), agenzia di marketing di Foiano della Chiana (AR). Rinnovo completo in stile **SaaS / Palantir**: bianco e nero, monospace, linee di tracciamento tra le sezioni, micro-animazioni su scroll e hover.

## Stack

- **Next.js 16** (App Router, TypeScript, Turbopack)
- **Tailwind CSS 4** + **shadcn/ui** (tema monocromatico, radius 0)
- **Lenis** per lo smooth scroll
- **Motion** (le animazioni 21st.dev-style) — reveal on scroll, hero animato, marquee
- **Icone 100% personalizzate** in `src/components/icons.tsx` (nessuna libreria icone)
- **Convex** per blog, portfolio e messaggi dal backoffice
- Font tondi coerenti col logo: Unbounded (display), Space Grotesk (testo), JetBrains Mono (label tecniche)

## Sviluppo locale

```bash
npm install
npm run dev        # http://localhost:3000
```

### Collegare Convex (blog + portfolio + backoffice)

```bash
npx convex dev     # crea il deployment, genera convex/_generated
```

Poi copia l'URL del deployment in `.env.local`:

```
NEXT_PUBLIC_CONVEX_URL=https://<deployment>.convex.cloud
```

Finché Convex non è collegato: il sito mostra il portfolio statico di fallback e il backoffice mostra la schermata "Collega Convex".

## Backoffice `/admin`

Accesso riservato alle credenziali configurate (default hardcoded in `src/lib/admin-credentials.ts`, sovrascrivibili via `AW_ADMIN_USERS` in `.env.local`). Dalla dashboard si possono:

- **Blog**: creare, modificare, pubblicare/rimandare in bozza, eliminare post (con copertina upload via Convex Storage)
- **Portfolio**: caricare lavori svolti (immagine, categoria, URL, descrizione, evidenza)
- **Messaggi**: leggere i contatti arrivati dal modulo su `/contatti` (e dalla landing ecommerce.andromediaweb.it)
- **Analisi e-commerce**: sondaggi "Analisi preliminare del tuo e-commerce" compilati su ecommerce.andromediaweb.it/analisi-preliminare

### Analisi e-commerce (bridge con ecommerce.andromediaweb.it)

```
landing /api/analisi ─▶ convex leads:create (guardia AW_GUARD_DIGEST)
                          ├─ tabella `leads` (status new → read → contacted, emailStatus pending/sent/failed)
                          └─ scheduler → leads:notify → Mailjet (fallback Resend) → toni@andromediaweb.it
/admin → Analisi e-commerce: badge notifiche non lette (aggiornato ogni 60s), KPI (da leggere, ultimi 7/30 giorni,
         % contattate, esito email), grafico 30 giorni, distribuzione per fascia di fatturato, filtri per stato,
         azioni: chiama, scrivi, segna letta/contattata, reinvia email, elimina (tutte registrate nell'audit).
```

- Funzioni: `convex/leads.ts` · server actions: `src/app/admin/leads-actions.ts` · vista: `src/components/admin/leads-view.tsx`.
- Letture protette da guardia (dati personali): il browser non legge mai `leads` direttamente.
- Variabili Convex: `MAILJET_API_KEY`, `MAILJET_API_SECRET`, `AW_EMAIL_FROM` (già usate dalla newsletter),
  `AW_LEADS_NOTIFY_TO` facoltativa (destinatari separati da virgola, default `toni@andromediaweb.it`).
- Le fasce `REVENUE_BANDS` devono coincidere con `analysis.revenueOptions` della landing.
- **Dopo modifiche in `convex/` serve `npx convex deploy`** (la build di Vercel non pubblica le funzioni Convex).

La sessione è un cookie httpOnly firmato HMAC (7 giorni).

## Struttura

```
src/app/(site)/     → home, servizi, chi-siamo, portfolio, blog, contatti, privacy, cookie
src/app/admin/      → gate autenticazione + dashboard backoffice
convex/             → schema + funzioni (posts, portfolio, messages)
src/components/     → design system (icons, nav, footer, hero, reveal, trace-line…)
public/branding/    → asset del logo forniti dal cliente
```

## Contatti

- info@andromediaweb.it — (+39) 351 672 8359
- Corso Vittorio Emanuele, 37 — Foiano della Chiana 52045 (AR)
- P. IVA 02449760517 — Andromeda di Toni Serban

## Tracciamento (Google Analytics 4 + Search Console)

- **Misurazione di prima parte** (`components/site/tracker.tsx` → `/api/events` → Convex) e **Google Analytics 4** (`components/site/google-analytics.tsx`) partono SOLO dopo il consenso "Misurazione" del banner cookie (`lib/consent.ts`).
- Variabili: `NEXT_PUBLIC_GA_ID` (ID `G-…`; vuoto = GA disattivato) · `NEXT_PUBLIC_GSC_VERIFICATION` (meta tag di verifica Search Console, facoltativa).
- GA4: segnali pubblicitari e personalizzazione annunci disattivati, Consent Mode (`ad_*` negati), nessuna richiesta a Google prima del consenso, `ga-disable-<ID>` alla revoca.
- Conversioni (`lib/analytics.ts → trackEvent`): `generate_lead` (form contatti), `newsletter_signup` (footer), `cta_click` (attributo `data-track`). Marcare i primi due come "eventi chiave" in GA4.
- Search Console non richiede codice di tracciamento: solo verifica di proprietà (DNS o meta tag) e invio della sitemap.
