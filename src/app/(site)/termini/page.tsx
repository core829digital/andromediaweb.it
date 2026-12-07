import type { Metadata } from "next";
import { Container, Section } from "@/components/section";
import { Reveal } from "@/components/reveal";
import { site } from "@/lib/site-data";
import { pageMetadata } from "@/lib/site-settings";

export const metadata: Metadata = pageMetadata("/termini", {
  title: "Termini di servizio",
  description: "Termini di servizio del sito Andromedia Web — Andromeda di Toni Serban, P.IVA 02449760517.",
});

const sections = [
  {
    h: "Oggetto",
    body: [
      "Questi termini disciplinano l'utilizzo del sito web andromediaweb.it e le richieste di preventivo inviate tramite i moduli o i canali di contatto indicati.",
      "I servizi professionali di Andromedia Web (brand identity, sviluppo di siti web ed e-commerce, SEO, social media, advertising, intelligenza artificiale) sono erogati sulla base di un preventivo e di un contratto dedicati: in caso di divergenza prevale sempre il contratto firmato con il cliente.",
    ],
  },
  {
    h: "Preventivi e incarichi",
    body: [
      "I preventivi sono gratuiti e non vincolanti, salvo indicazione diversa, e hanno una validità di 30 giorni dalla data di emissione.",
      "L'invio di una richiesta tramite il sito non costituisce accordo contrattuale: l'incarico nasce solo dall'accettazione del preventivo da entrambe le parti.",
      "Tempi, deliverable, revisioni incluse e condizioni di pagamento sono specificati in ogni preventivo.",
    ],
  },
  {
    h: "Uso consentito del sito",
    body: [
      "Il contenuto del sito (testi, grafica, loghi, layout, codice sorgente, immagini) è proprietà di Andromeda di Toni Serban, salvo diversa indicazione, ed è protetto dalle leggi sulla proprietà intellettuale.",
      "È consentita la consultazione e la condivisione dei link alle pagine del sito. Non è consentito riprodurre, modificare, rivenedere o riutilizzare i contenuti per finalità commerciali senza autorizzazione scritta.",
      "I progetti mostrati nel portfolio appartengono ai rispettivi clienti e sono presentati a scopo dimostrativo; i marchi di terzi citati restano ai legittimi proprietari.",
    ],
  },
  {
    h: "Link e contenuti di terze parti",
    body: [
      "Il sito può contenere link verso risorse esterne (siti di clienti, partner o piattaforme). Non esercitiamo alcun controllo sui contenuti di tali risorse e non ne assumiamo responsabilità.",
    ],
  },
  {
    h: "Esclusione di garanzie e limitazione di responsabilità",
    body: [
      "Il sito è fornito \"così com'è\", senza garanzia di continuità del servizio, assenza di errori o interruzioni. Ci impegniamo a correggere tempestivamente eventuali anomalie che ci vengono segnalate.",
      "Nei limiti consentiti dalla legge, non rispondiamo di danni indiretti, perdite di profitto o di dati conseguenti all'uso del sito, né di inesattezze dei contenuti di terze parti raggiungibili tramite link.",
      "Nulla di quanto presente su questo sito costituisce consulenza legale, fiscale o finanziaria.",
    ],
  },
  {
    h: "Modifiche a questi termini",
    body: [
      "Potremmo aggiornare questi termini in qualsiasi momento; la versione aggiornata sarà pubblicata su questa pagina con la data di ultima modifica. L'uso del sito dopo la pubblicazione implica l'accettazione della versione aggiornata.",
    ],
  },
  {
    h: "Legge applicabile e foro competente",
    body: [
      "Questi termini sono disciplinati dalla legge italiana. Per ogni controversia è competente il foro di Arezzo, salvi i casi in cui la legge riserva al consumatore il foro del proprio luogo di residenza.",
    ],
  },
  {
    h: "Contatti",
    body: [
      `Per qualsiasi domanda su questi termini:\n${site.legal.holder} — ${site.contact.email}\nP. IVA: ${site.legal.piva}`,
    ],
  },
];

export default function TerminiPage() {
  return (
    <Section className="pt-40 pb-28">
      <Container className="max-w-3xl">
        <Reveal eager>
          <h1 className="font-heading text-[2.16rem] leading-none md:text-[3.24rem]">Termini di servizio</h1>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            Semplici, leggibili e in italiano: cosa puoi fare con questo sito, come nascono
            gli incarichi e quali sono i limiti di responsabilità.
          </p>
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
