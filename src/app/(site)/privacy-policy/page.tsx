import type { Metadata } from "next";
import { Container, Section } from "@/components/section";
import { Reveal } from "@/components/reveal";
import { site } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy di Andromedia Web — Andromeda di Toni Serban, P.IVA 02449760517.",
};

const sections = [
  {
    h: "Titolare del Trattamento dei Dati",
    body: [
      `${site.legal.holder}\n${site.legal.legalAddress}\nP. IVA: ${site.legal.piva}`,
      "Indirizzo email del Titolare: toni@andromediaweb.it",
    ],
  },
  {
    h: "Quali dati trattiamo, in concreto",
    body: [
      "Dati di contatto che ci fornisci volontariamente (nome, indirizzo email, messaggio) tramite il form di contatto o i canali diretti. Vengono salvati nel database del sito e usati esclusivamente per risponderti e per l'eventuale successivo incarico.",
      "Dati di utilizzo pseudonimizzati (pagine viste, click su sezioni e CTA, orario, eventuale pagina di provenienza): raccolti solo con il tuo consenso, con strumenti di prima parte, senza cookie e senza identificativi. Non contengono il tuo indirizzo IP e non permettono di risalire a te come persona.",
      "Dati degli amministratori: chi accede all'area riservata del sito lascia una traccia nel registro di sicurezza (email, azione, data e ora, indirizzo IP). Serve a proteggere il sito, non viene usato per altro.",
      "Preferenze locali (tema chiaro/scuro, scelte sul consenso): salvate solo nel tuo browser, non lasciano mai il tuo dispositivo.",
      "NON trattiamo: dati sensibili, dati di minori intenzionalmente, dati raccolti da tracker di terze parti (non ne usiamo nessuno).",
    ],
  },
  {
    h: "Finalità e base giuridica",
    body: [
      "Rispondere alle tue richieste e gestire eventuali incarichi (base giuridica: esecuzione di misure precontrattuali e del contratto, art. 6.1.b GDPR; per comunicazioni successive, eventuale consenso).",
      "Migliorare il sito con statistiche aggregate di prima parte (base giuridica: consenso, art. 6.1.a GDPR, revocabile dal link \"Preferenze cookie\" nel footer).",
      "Sicurezza e prevenzione abusi (rate limiting, registro di sicurezza: interesse legittimo, art. 6.1.f GDPR).",
      "Adempimenti di legge (fatturazione e contabilità quando nasce un incarico: obbligo legale, art. 6.1.c GDPR).",
    ],
  },
  {
    h: "Modalità del trattamento e sicurezza",
    body: [
      "Il trattamento avviene con strumenti informatici, per il tempo strettamente necessario alle finalità indicate. Adottiamo misure tecniche adeguate: comunicazioni cifrate (HTTPS), firme di autenticità sui dati di statistica, limitazione dei tentativi di accesso all'area riservata, sanitizzazione degli input, sessioni amministrative firmate e scadenza automatica.",
      "Non vendiamo, non cediamo e non incrociamo i tuoi dati con terzi a fini di marketing.",
    ],
  },
  {
    h: "Dove sono i dati e per quanto tempo",
    body: [
      "Il sito è pubblicato su piattaforme cloud di fornitori professionali (hosting applicativo e database), con accordi contrattuali che garantiscono il livello di protezione richiesto dal GDPR. I dati di contatto restano nel database fino a quando servono per gestire la richiesta (o fino alla tua richiesta di cancellazione); i dati di statistica sono cancellati dopo 90 giorni; i log di sicurezza dopo 90 giorni.",
      "Quando nasce un incarico, i dati necessari alla contabilità sono conservati per il periodo richiesto dalla legge fiscale (di norma 10 anni).",
    ],
  },
  {
    h: "Diritti dell'Utente",
    body: [
      "Nei limiti previsti dalla legge hai diritto di: revocare il consenso in ogni momento; accedere ai tuoi dati; chiederne rettificazione, limitazione, cancellazione o portabilità; opporsi al trattamento; proporre reclamo al Garante per la protezione dei Dati Personali (www.garanteprivacy.it) o agire in sede giudiziale.",
      "Per esercitare i diritti scrivi a toni@andromediaweb.it: la richiesta è gratuita e rispondiamo entro un mese.",
    ],
  },
  {
    h: "Newsletter",
    body: [
      "Il modulo newsletter in fondo alla pagina è attualmente in anteprima e non trasmette i dati inseriti ad alcun sistema: quando il servizio diventerà attivo, aggiorneremo questa informativa e chiederemo un consenso esplicito prima di registrare qualsiasi iscrizione.",
    ],
  },
  {
    h: "Modifiche a questa policy",
    body: [
      "Il Titolare può aggiornare questa informativa in qualunque momento; la data di ultima modifica è indicata in fondo alla pagina. Le modifiche sostanziali verranno segnalate con un avviso sul sito.",
    ],
  },
  {
    h: "Definizioni essenziali",
    body: [
      "Dato Personale: qualunque informazione che renda identificata o identificabile una persona fisica. Dato di Utilizzo: informazioni raccolte automaticamente durante l'uso del sito (pagine visitate, orari, caratteristiche del dispositivo). Interessato: la persona fisica a cui si riferiscono i dati, che coincide con l'Utente del sito.",
      "Unione Europea (o UE): salvo ove diversamente specificato, ogni riferimento all'Unione Europea si intende esteso a tutti gli stati membri dell'Unione Europea e dello Spazio Economico Europeo.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <Section className="pt-40 pb-28">
      <Container className="max-w-3xl">
        <Reveal>
          <h1 className="font-heading text-[2.16rem] leading-none md:text-[3.24rem]">Privacy Policy</h1>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            Questa informativa descrive concretamente come trattiamo i dati su questo sito —
            cosa raccogliamo, perché, per quanto tempo e con quali diritti a tua disposizione.
            Puoi stamparla con il comando di stampa di qualsiasi browser.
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
