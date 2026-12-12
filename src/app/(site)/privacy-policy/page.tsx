import type { Metadata } from "next";
import { Container, Section } from "@/components/section";
import { Reveal } from "@/components/reveal";
import { site } from "@/lib/site-data";
import { pageMetadata } from "@/lib/site-settings";

export const metadata: Metadata = pageMetadata("/privacy-policy", {
  title: "Privacy Policy",
  description: "Privacy Policy di Andromedia Web — Andromeda di Toni Serban, P.IVA 02449760517.",
});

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
      "Indirizzo email (ed eventualmente nome e gruppo) che ci fornisci iscrivendoti alla newsletter dal form in fondo al sito o su nostra richiesta esplicita. Resta nel database fino alla tua disiscrizione, che puoi fare in un click dal link presente in ogni email.",
      "Dati di utilizzo pseudonimizzati (pagine viste, click su sezioni e CTA, orario, eventuale pagina di provenienza): raccolti solo con il tuo consenso, con strumenti di prima parte, senza cookie e senza identificativi. Non contengono il tuo indirizzo IP e non permettono di risalire a te come persona.",
      "Dati tecnici della richiesta elaborati da Cloudflare Turnstile, il servizio anti-bot che protegge il form contatti, l'iscrizione alla newsletter e l'accesso all'area riservata: serve a distinguere le persone dai bot e non usa i dati per profilarti.",
      "Dati degli amministratori: chi accede all'area riservata del sito lascia una traccia nel registro di sicurezza (email, azione, data e ora, indirizzo IP). Serve a proteggere il sito, non viene usato per altro.",
      "Preferenze locali (tema chiaro/scuro, scelte sul consenso): salvate solo nel tuo browser, non lasciano mai il tuo dispositivo.",
      "Dati di utilizzo raccolti con Google Analytics 4 (provenienza delle visite, pagine viste, dispositivo e browser in forma aggregata, invii dei form e click sui pulsanti): solo con il tuo consenso, tramite cookie di Google; l'indirizzo IP non viene registrato e i segnali per la pubblicità e la personalizzazione degli annunci sono disattivati. Dettagli nella Cookie Policy.",
      "NON trattiamo: dati sensibili, dati di minori intenzionalmente, dati raccolti da tracker pubblicitari o di profilazione di terze parti (non ne usiamo nessuno: Google Analytics è usato solo per statistiche e solo con il tuo consenso).",
    ],
  },
  {
    h: "Finalità e base giuridica",
    body: [
      "Rispondere alle tue richieste e gestire eventuali incarichi (base giuridica: esecuzione di misure precontrattuali e del contratto, art. 6.1.b GDPR; per comunicazioni successive, eventuale consenso).",
      "Inviarti la newsletter a cui ti sei iscritto (base giuridica: consenso, art. 6.1.a GDPR, revocabile in ogni momento con il link di disiscrizione presente in fondo a ogni email).",
      "Migliorare il sito e misurare i contatti generati con statistiche di prima parte e Google Analytics 4 (base giuridica: consenso, art. 6.1.a GDPR, revocabile dal link \"Preferenze cookie\" nel footer).",
      "Sicurezza e prevenzione abusi, inclusa la verifica anti-bot dei form (rate limiting, Turnstile, registro di sicurezza: interesse legittimo, art. 6.1.f GDPR).",
      "Adempimenti di legge (fatturazione e contabilità quando nasce un incarico: obbligo legale, art. 6.1.c GDPR).",
    ],
  },
  {
    h: "Modalità del trattamento e sicurezza",
    body: [
      "Il trattamento avviene con strumenti informatici, per il tempo strettamente necessario alle finalità indicate. Adottiamo misure tecniche adeguate: comunicazioni cifrate (HTTPS), firme di autenticità sui dati di statistica, limitazione dei tentativi di accesso all'area riservata, sanitizzazione degli input, sessioni amministrative firmate e scadenza automatica.",
      "L'invio delle newsletter avviene tramite un fornitore di posta transazionale professionale, che riceve solo l'indirizzo email e il contenuto della comunicazione per il tempo necessario alla consegna. La verifica anti-bot è affidata a Cloudflare Turnstile. Solo con il tuo consenso, le statistiche di utilizzo sono elaborate da Google Ireland Limited (Google Analytics 4), come descritto nella Cookie Policy. Se scegli volontariamente una lingua diversa dall'italiano, il testo pubblico della pagina (mai i dati inseriti nei moduli) viene inviato a Google Translate per la traduzione automatica; senza questa scelta non avviene alcun invio.",
      "Non vendiamo, non cediamo e non incrociamo i tuoi dati con terzi a fini di marketing.",
    ],
  },
  {
    h: "Dove sono i dati e per quanto tempo",
    body: [
      "Il sito è pubblicato su piattaforme cloud di fornitori professionali (hosting applicativo e database), con accordi contrattuali che garantiscono il livello di protezione richiesto dal GDPR. I dati di contatto restano nel database fino a quando servono per gestire la richiesta (o fino alla tua richiesta di cancellazione); gli indirizzi email della newsletter restano fino alla disiscrizione; i dati di statistica di prima parte sono cancellati dopo 90 giorni e quelli di Google Analytics dopo un massimo di 14 mesi; i log di sicurezza dopo 90 giorni.",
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
      "Ti iscrivi dal form in fondo al sito (o su nostra richiesta esplicita, se hai già un rapporto con noi): raccogliamo l'indirizzo email e, se li fornisci, nome e gruppo di appartenenza. Usiamo questi dati solo per inviarti le nostre comunicazioni periodiche.",
      "Ogni email contiene un link di disiscrizione automatico, personale e immediato: non serve scriverci, non serve motivare la scelta. Puoi anche chiedere la cancellazione completa scrivendo a toni@andromediaweb.it.",
      "Non usiamo la newsletter per profilazione, non incrociamo gli iscritti con altre fonti e non cediamo l'elenco a nessuno. L'invio avviene con un fornitore di posta transazionale che tratta gli indirizzi solo per la consegna.",
      "Il form di iscrizione è protetto da Cloudflare Turnstile per impedire iscrizioni automatiche da parte di bot.",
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
        <Reveal eager>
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
