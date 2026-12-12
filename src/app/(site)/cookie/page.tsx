import type { Metadata } from "next";
import { Container, Section } from "@/components/section";
import { Reveal } from "@/components/reveal";
import { site } from "@/lib/site-data";
import { pageMetadata } from "@/lib/site-settings";
import { OpenConsentButton } from "@/components/site/cookie-banner";

export const metadata: Metadata = pageMetadata("/cookie", {
  title: "Cookie Policy",
  description: "Cookie Policy di Andromedia Web — quali strumenti usiamo davvero e come gestire le preferenze.",
});

const sections = [
  {
    h: "Introduzione",
    body: [
      "Questo documento descrive, in modo semplice e veritiero, le tecnologie che questo sito utilizza sul dispositivo dell'Utente (cookie, archiviazione locale e strumenti di misurazione, sinteticamente definiti \"Strumenti di Tracciamento\").",
      "Andromedia Web ha fatto una scelta precisa: su questo sito NON sono presenti cookie di profilazione, né tracker pubblicitari o sociali di terze parti. Le statistiche sono di prima parte, a cui si aggiunge — solo con il tuo consenso — Google Analytics 4 per misurare traffico e contatti, con i segnali pubblicitari disattivati.",
    ],
  },
  {
    h: "Strumenti tecnici e funzionali (sempre attivi, senza consenso)",
    body: [
      "Preferenza tema chiaro/scuro: salvata nel browser (localStorage, chiave aw-theme) per non rifare la scelta a ogni visita. Resta sul tuo dispositivo finché non la cancelli.",
      "Sessione dell'area riservata: il cookie aw_admin è impostato soltanto quando un amministratore accede al backoffice. È un cookie tecnico di sessione (7 giorni, protetto, invisibile ai JavaScript di pagina) e non viene mai usato per tracciare la navigazione pubblica.",
      "Questi strumenti sono strettamente necessari al funzionamento del sito e non richiedono consenso: nessuno di essi raccoglie dati per finalità di marketing.",
    ],
  },
  {
    h: "Misurazione: statistiche di prima parte e Google Analytics 4 (solo con il tuo consenso)",
    body: [
      "Con il tuo consenso raccogliamo statistiche anonime di prima parte: pagine visualizzate, click su sezioni e pulsanti, orario della visita e, se presente, la pagina di provenienza.",
      "Come: nessun cookie, nessun identificativo persistente, nessun fingerprinting. I dati viaggiano dal tuo browser al nostro server, che li firma e li salva nel nostro database. Non ricaviamo il tuo profilo, non incrociamo i dati con altri database, non li condividiamo con nessuno.",
      "Conservazione: 90 giorni, poi cancellazione automatica o manuale.",
      "Google Analytics 4: con il tuo consenso usiamo anche Google Analytics 4, servizio di Google Ireland Limited, per capire da dove arrivano le visite e quanti contatti (form, iscrizioni alla newsletter, click sui pulsanti) generano. Lo script di Google viene caricato solo dopo il tuo consenso e imposta cookie di prima parte (_ga e _ga_*, fino a 2 anni). Abbiamo disattivato i segnali Google per la pubblicità e la personalizzazione degli annunci, e non colleghiamo questi dati ad altri servizi pubblicitari. Gli indirizzi IP non vengono registrati da Google Analytics 4.",
      "Google Analytics 4 — conservazione: i dati di utilizzo restano nella proprietà Analytics per un massimo di 14 mesi. Possibile trasferimento verso Google LLC (Stati Uniti) con le garanzie previste dal GDPR (EU-US Data Privacy Framework e clausole contrattuali standard).",
      "Base giuridica: consenso (art. 6.1.a GDPR), revocabile in ogni momento dalle Preferenze cookie.",
    ],
  },
  {
    h: "Strumenti di terze parti",
    body: [
      "Per completezza, ecco cosa NON usiamo: pixel Meta/Facebook o LinkedIn, widget social incorporati, mappe incorporate, cookie pubblicitari di terze parti. L'unico strumento di terze parti per le statistiche è Google Analytics 4, attivo solo con il tuo consenso (vedi sopra).",
      "L'unico servizio esterno è Cloudflare Turnstile, attivo solo sui form (contatti, iscrizione newsletter) e sull'accesso all'area riservata. È una verifica anti-bot: carica uno script da challenges.cloudflare.com, non installa cookie di profilazione e non traccia la tua navigazione. Non richiede consenso perché serve esclusivamente alla sicurezza del sito (interesse legittimo).",
      "Traduzione automatica (facoltativa): solo se scegli una lingua diversa dall'italiano dal selettore nel footer, il testo visibile della pagina viene inviato a Google Translate (Google) per essere tradotto nel tuo browser. Non viene inviato nulla di ciò che scrivi nei moduli e la funzione non installa cookie: la lingua scelta è salvata solo nel tuo browser (localStorage) e le traduzioni restano in memoria per la sessione. Lo stesso vale per la pagina ecommerce.andromediaweb.it. Scegliendo l'italiano non viene effettuata alcuna richiesta verso Google.",
      "I caratteri tipografici sono serviti direttamente dal nostro server (self-hosted): nessuna richiesta verso Google o altri fornitori durante la navigazione.",
      "Se in futuro attiveremo altri servizi di terze parti, aggiorneremo questa pagina e ti chiederemo nuovamente il consenso prima di qualsiasi attivazione.",
    ],
  },
  {
    h: "Come gestire le preferenze",
    body: [
      "Alla prima visita il sito mostra un banner con tre scelte: \"Accetta tutto\", \"Solo necessari\" oppure \"Personalizza\". Rifiutare è semplice come accettare.",
      "Puoi cambiare idea in qualsiasi momento: apri le preferenze dal link \"Preferenze cookie\" nel footer di ogni pagina, o dal pulsante qui sotto.",
      "Puoi anche cancellare manualmente i dati salvati dalle impostazioni del tuo browser (localStorage e cookie). Se cancelli la scelta, il banner ti ricounterà alla prossima visita.",
    ],
  },
  {
    h: "Conseguenze del rifiuto",
    body: [
      "Rifiutando la misurazione il sito funziona esattamente allo stesso modo: l'unica differenza è che né le nostre statistiche interne né Google Analytics conteranno la tua visita. Nessun contenuto, funzionalità o prezzo cambia in base alla tua scelta.",
    ],
  },
  {
    h: "Titolare del Trattamento dei Dati",
    body: [
      `${site.legal.holder}\n${site.legal.legalAddress}\nIndirizzo email del Titolare: toni@andromediaweb.it`,
    ],
  },
  {
    h: "Definizioni e riferimenti legali",
    body: [
      "Cookie: piccole porzioni di dati conservate dal browser dell'Utente. Strumento di Tracciamento: qualsiasi tecnologia — cookie, identificativi univoci, web beacons, fingerprinting — che consenta di raccogliere o salvare informazioni sul dispositivo dell'Utente.",
      "Riferimenti normativi: Regolamento (UE) 2016/679 (GDPR), art. 122 Codice Privacy (d.lgs. 196/2003, come modificato d.lgs. 101/2018) e linee guida del Garante per la protezione dei Dati Personali in materia di cookie.",
      "Per i dati personali e i diritti dell'Utente consulta la Privacy Policy.",
    ],
  },
];

export default function CookiePage() {
  return (
    <Section className="pt-40 pb-28">
      <Container className="max-w-3xl">
        <Reveal eager>
          <h1 className="font-heading text-[2.16rem] leading-none md:text-[3.24rem]">Cookie</h1>
        </Reveal>
        <div className="mt-14 space-y-12">
          {sections.map((s) => (
            <Reveal key={s.h}>
              <section>
                <h2 className="font-heading text-[0.904rem] leading-[1.4] tracking-wide">{s.h}</h2>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                  {s.body.map((p, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {p}
                    </p>
                  ))}
                  {s.h === "Come gestire le preferenze" && (
                    <OpenConsentButton className="mt-2 inline-flex h-10 items-center rounded-full border border-border px-5 text-xs tracking-[0.02em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground">
                      Apri le preferenze cookie
                    </OpenConsentButton>
                  )}
                </div>
              </section>
            </Reveal>
          ))}
        </div>
        <p className="mt-16 font-sans text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          Ultima modifica: {site.legal.lastUpdate}
        </p>
      </Container>
    </Section>
  );
}
