# Tasks — Andromedia Web 2.0

## Aperti
- [ ] **Servizi — inizio anticipato:** far partire le card dei servizi un po' prima (arrivo della sezione / inizio animazione).
- [ ] **Upgrade di sicurezza Next.js:** Next 16.4.3 ha una vulnerabilità nota segnalata dal build; valutare `next up` (aggiornamento in background).

## Completati
- [x] Backoffice — Portfolio: modifica dei lavori esistenti (pulsante Modifica su ogni card, form precompilato, immagine conservata se non sostituita) e ordinamento manuale con frecce Sposta su/giù (`sortOrder` su Convex, persistito e rispecchiato nel frontend). Pulsante "Nuovo lavoro" apre il form solo quando serve.
- [x] Backoffice — Blog: campo "Data di pubblicazione" nell'editor dei post; definisce l'ordine nel blog pubblico (i post senza data usano la data di creazione). Data visibile nella tabella del backoffice, nel badge del blog, nell'articolo singolo e nel JSON-LD (`publishedAt ?? createdAt`).
- [x] Backoffice — Blog: ordinamento manuale con frecce Sposta su/giù nella tabella (`sortOrder` su Convex; l'ordine manuale ha la priorità sulla data; i nuovi post entrano in cima quando l'ordine manuale è attivo).
- [x] GDPR/cookie: banner a doppio livello (Accetta tutto / Solo necessari / Personalizza con toggle per categoria), consenso persistito in localStorage e revocabile ("Preferenze cookie" nel footer e su /cookie), tracker di prima parte attivato solo dopo consenso. Cookie policy e Privacy Policy riscritte in modo veritiero (nessun tracker di terze parti; statistiche di prima parte senza cookie, 90 giorni). Nuova pagina Termini di servizio (/termini) + link nel footer e in sitemap. Data "Ultima modifica" aggiornata a 16/11/2026 su tutte le pagine legali.
- [x] Backoffice: restyling grafico completo allineato al sito — card `rounded-2xl`, input e textarea `rounded-xl`, pulsanti primari/secondari a pillola, icon-button circolari, chip e badge arrotondati, micro-label in sans (mono solo per dati grezzi: date, slug, path, audit, assi grafici), header con solo logo senza la scritta "Backoffice" (mobile e desktop).
- [x] Menu mobile del backoffice a tendina in stile iOS: trigger con vista corrente, segno di spunta sulla voce attiva, azioni (Vedi sito, Esci) dentro il menu, chiusura a tocco esterno/Escape, frecce da tastiera, ricordo dell'ultima vista.
- [x] Allineamento mobile sezione servizi: gutter inizio/fine identici a 20px (`5ae2cbc`).
- [x] Prima card a 1mm dalla linea iniziale su mobile (`7ecc052`).
- [x] Favicon aggiornato, og:image galassia, manifest, meta social completi (`7ecc052`).
