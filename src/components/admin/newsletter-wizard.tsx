"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import {
  newsTestSend,
  newsCampaignSave,
  newsCampaignSchedule,
  newsCampaignSendNow,
  newsPreview,
  type BlockInput,
} from "@/app/admin/newsletter-actions";
import {
  BUTTON_COLORS,
  type Block,
  type BlockType,
  type Campaign,
  toLocalInputValue,
} from "./newsletter-types";

const inputCls =
  "h-11 w-full rounded-xl border border-border bg-transparent px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground";
const textareaCls =
  "w-full rounded-xl border border-border bg-transparent px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground";
const labelCls = "micro-label mb-1.5 block";

const STEPS = [
  { n: 1, label: "Informazioni" },
  { n: 2, label: "Contenuto" },
  { n: 3, label: "Invio" },
];

const BLOCK_LABELS: Record<BlockType, string> = {
  heading: "Titolo",
  text: "Testo",
  image: "Immagine",
  button: "Pulsante",
  divider: "Separatore",
  spacer: "Spazio",
};

function newBlock(type: BlockType): Block {
  switch (type) {
    case "heading":
      return { type, text: "" };
    case "text":
      return { type, text: "" };
    case "image":
      return { type, url: "", alt: "", caption: "" };
    case "button":
      return { type, text: "Scopri di più", url: "", color: BUTTON_COLORS[0].value };
    case "divider":
      return { type };
    case "spacer":
      return { type, size: 28 };
    default:
      return { type: "text", text: "" };
  }
}

/**
 * Creazione / modifica guidata in 3 passaggi: informazioni, contenuto con
 * anteprima live e email di prova, quindi scelta dell'invio (subito o programmato).
 */
export function NewsletterWizard({
  campaign,
  groups,
  defaultTestEmail,
  onDone,
  onCancel,
}: {
  campaign: Campaign | null;
  groups: string[];
  defaultTestEmail: string;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(campaign?.title ?? "");
  const [subject, setSubject] = useState(campaign?.subject ?? "");
  const [previewText, setPreviewText] = useState(campaign?.previewText ?? "");
  const [audience, setAudience] = useState(campaign?.audience ?? "all");
  const [blocks, setBlocks] = useState<Block[]>(campaign?.blocks?.length ? campaign.blocks : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /* Step 2: anteprima + email di prova */
  const [previewHtml, setPreviewHtml] = useState("");
  const [testTo, setTestTo] = useState(defaultTestEmail);
  const [testMessage, setTestMessage] = useState("");
  const [testBusy, setTestBusy] = useState(false);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Step 3: modalità di invio */
  const [mode, setMode] = useState<"draft" | "now" | "schedule">(
    campaign?.status === "scheduled" ? "schedule" : "draft"
  );
  const [scheduleAt, setScheduleAt] = useState(toLocalInputValue(campaign?.scheduledAt));

  useEffect(() => {
    if (step !== 2) return;
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => {
      void newsPreview({
        subject: subject || "Anteprima newsletter",
        previewText,
        blocks: blocks as BlockInput[],
      })
        .then((r) => setPreviewHtml(r.ok && r.html ? r.html : ""))
        .catch(() => setPreviewHtml(""));
    }, 450);
    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
    };
  }, [step, subject, previewText, blocks]);

  function patchBlock(index: number, patch: Partial<Block>) {
    setBlocks((all) => all.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  }

  function moveBlock(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setBlocks(copy);
  }

  async function saveDraft(): Promise<string> {
    const r = await newsCampaignSave(campaign?._id ?? null, {
      title,
      subject,
      previewText,
      blocks: blocks as BlockInput[],
      audience,
    });
    if (!r.ok || !r.id) throw new Error(r.error ?? "Errore di salvataggio");
    return r.id;
  }

  async function run(mode: "draft" | "now" | "schedule") {
    setBusy(true);
    setError("");
    try {
      if (!title.trim()) throw new Error("Inserisci il titolo interno della campagna.");
      if (!subject.trim()) throw new Error("Inserisci l'oggetto dell'email.");
      const id = await saveDraft();
      if (mode === "schedule") {
        const ts = scheduleAt ? new Date(scheduleAt).getTime() : NaN;
        if (!Number.isFinite(ts)) throw new Error("Scegli data e ora dell'invio.");
        const r = await newsCampaignSchedule(id, ts);
        if (!r.ok) throw new Error(r.error ?? "Errore di programmazione");
        onDone("Campagna programmata");
      } else if (mode === "now") {
        const r = await newsCampaignSendNow(id);
        if (!r.ok) throw new Error(r.error ?? "Errore di invio");
        onDone("Invio avviato");
      } else {
        onDone(campaign ? "Bozza aggiornata" : "Bozza creata");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore inatteso.");
      setBusy(false);
    }
  }

  async function sendTest() {
    setTestBusy(true);
    setTestMessage("");
    try {
      const r = await newsTestSend({
        to: testTo,
        subject: subject || "Prova newsletter",
        previewText,
        blocks: blocks as BlockInput[],
      });
      setTestMessage(r.ok ? "Email di prova inviata" : `Errore: ${r.error}`);
    } catch (err) {
      setTestMessage(err instanceof Error ? err.message : "Errore di invio");
    } finally {
      setTestBusy(false);
    }
  }

  const stepTitle =
    step === 1
      ? "Informazioni di base"
      : step === 2
        ? "Scrittura e grafica"
        : "Data e invio";

  return (
    <div className="space-y-8">
      {/* Intestazione + stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl">
            {campaign ? "Modifica newsletter" : "Nuova newsletter"}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">{stepTitle}</p>
        </div>
        <button
          onClick={onCancel}
          className="flex h-10 items-center gap-2 rounded-full border border-border px-5 text-xs tracking-[0.02em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
        >
          <Icon name="close" size={13} /> Chiudi
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STEPS.map((s) => (
          <button
            key={s.n}
            onClick={() => {
              if (s.n < step || (s.n === 2 && title && subject)) setStep(s.n);
            }}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.22em] transition-colors",
              step === s.n
                ? "border-foreground bg-foreground text-background"
                : s.n < step
                  ? "border-foreground/60 text-foreground"
                  : "border-border text-muted-foreground"
            )}
          >
            {s.n < step ? <Icon name="check" size={11} /> : <span className="font-mono">{s.n}</span>}
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="flex items-center gap-2 rounded-xl border border-destructive/40 px-4 py-2.5 text-xs text-destructive">
          <Icon name="close" size={13} /> {error}
        </p>
      )}

      {/* ---------- STEP 1 ---------- */}
      {step === 1 && (
        <div className="rounded-2xl border border-border p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelCls}>Titolo interno della campagna</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Es. Lancio servizio SEO — novembre"
                className={inputCls}
              />
              <p className="mt-1.5 text-[10px] text-muted-foreground/70">
                Lo vedi solo tu nel backoffice.
              </p>
            </div>
            <div>
              <label className={labelCls}>Oggetto dell&apos;email</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Quello che leggeranno nella casella di posta"
                maxLength={200}
                className={inputCls}
              />
              <p className="mt-1.5 text-[10px] text-muted-foreground/70">{subject.length}/200</p>
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Testo di anteprima (facoltativo)</label>
              <input
                value={previewText}
                onChange={(e) => setPreviewText(e.target.value)}
                placeholder="Piccola frase mostrata accanto all'oggetto in alcuni client email"
                maxLength={200}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Destinatari</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className={cn(inputCls, "appearance-none")}
              >
                <option value="all">Tutti gli iscritti</option>
                {groups.map((g) => (
                  <option key={g} value={g}>
                    Gruppo: {g}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[10px] text-muted-foreground/70">
                I gruppi si creano dalla sezione Iscritti qui sotto.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ---------- STEP 2 ---------- */}
      {step === 2 && (
        <div className="grid gap-6 xl:grid-cols-[1fr_520px]">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(BLOCK_LABELS) as BlockType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setBlocks((all) => [...all, newBlock(t)])}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[10px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  <Icon name="plus" size={11} /> {BLOCK_LABELS[t]}
                </button>
              ))}
            </div>

            {blocks.length === 0 && (
              <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                Aggiungi titoli, testi, immagini o pulsanti per comporre la newsletter.
              </p>
            )}

            {blocks.map((b, i) => (
              <div key={i} className="rounded-2xl border border-border p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="micro-label">{BLOCK_LABELS[b.type]}</p>
                  <div className="flex gap-1">
                    <button
                      title="Sposta su"
                      disabled={i === 0}
                      onClick={() => moveBlock(i, -1)}
                      className="flex h-7 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <Icon name="chevron-up" size={12} />
                    </button>
                    <button
                      title="Sposta giù"
                      disabled={i === blocks.length - 1}
                      onClick={() => moveBlock(i, 1)}
                      className="flex h-7 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <Icon name="chevron-down" size={12} />
                    </button>
                    <button
                      title="Elimina blocco"
                      onClick={() => setBlocks((all) => all.filter((_, j) => j !== i))}
                      className="flex h-7 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                    >
                      <Icon name="trash" size={12} />
                    </button>
                  </div>
                </div>

                {b.type === "heading" && (
                  <input
                    value={b.text ?? ""}
                    onChange={(e) => patchBlock(i, { text: e.target.value })}
                    placeholder="Titolo della sezione"
                    className={inputCls}
                  />
                )}
                {b.type === "text" && (
                  <textarea
                    rows={5}
                    value={b.text ?? ""}
                    onChange={(e) => patchBlock(i, { text: e.target.value })}
                    placeholder={"Scrivi il testo…\n\nLascia una riga vuota per un nuovo paragrafo. Usa {{nome}} per il nome dell'iscritto."}
                    className={textareaCls}
                  />
                )}
                {b.type === "image" && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className={labelCls}>URL immagine</label>
                      <input
                        value={b.url ?? ""}
                        onChange={(e) => patchBlock(i, { url: e.target.value })}
                        placeholder="https://…"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Testo alternativo</label>
                      <input
                        value={b.alt ?? ""}
                        onChange={(e) => patchBlock(i, { alt: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Didascalia</label>
                      <input
                        value={b.caption ?? ""}
                        onChange={(e) => patchBlock(i, { caption: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
                {b.type === "button" && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <label className={labelCls}>Etichetta</label>
                      <input
                        value={b.text ?? ""}
                        onChange={(e) => patchBlock(i, { text: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Link</label>
                      <input
                        value={b.url ?? ""}
                        onChange={(e) => patchBlock(i, { url: e.target.value })}
                        placeholder="https://…"
                        className={inputCls}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelCls}>Colore</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {BUTTON_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => patchBlock(i, { color: c.value })}
                            className={cn(
                              "flex h-8 items-center gap-2 rounded-full border px-3 text-[10px] uppercase tracking-[0.16em] transition-colors",
                              (b.color ?? BUTTON_COLORS[0].value) === c.value
                                ? "border-foreground text-foreground"
                                : "border-border text-muted-foreground hover:border-foreground"
                            )}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: c.value }}
                              aria-hidden="true"
                            />
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {b.type === "divider" && (
                  <p className="text-xs text-muted-foreground">Linea di separazione orizzontale.</p>
                )}
                {b.type === "spacer" && (
                  <div className="flex gap-2">
                    {[16, 28, 40].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => patchBlock(i, { size })}
                        className={cn(
                          "h-8 rounded-full border px-3 text-[10px] uppercase tracking-[0.16em] transition-colors",
                          (b.size ?? 28) === size
                            ? "border-foreground text-foreground"
                            : "border-border text-muted-foreground hover:border-foreground"
                        )}
                      >
                        {size === 16 ? "Piccolo" : size === 28 ? "Medio" : "Grande"}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Anteprima + prova */}
          <div className="space-y-4">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-2xl border border-border p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="micro-label">Anteprima email</p>
                  <span className="font-mono text-[10px] text-muted-foreground">600px</span>
                </div>
                <iframe
                  title="Anteprima newsletter"
                  sandbox=""
                  srcDoc={previewHtml}
                  className="h-[480px] w-full rounded-xl border border-border bg-white"
                />
              </div>

              <div className="rounded-2xl border border-border p-4">
                <p className="micro-label mb-3">Email di prova</p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={testTo}
                    onChange={(e) => setTestTo(e.target.value)}
                    placeholder="tua@email.it"
                    className="h-10 w-full rounded-xl border border-border bg-transparent px-3 text-xs outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground"
                  />
                  <button
                    type="button"
                    onClick={sendTest}
                    disabled={testBusy}
                    className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-border px-4 text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-50"
                  >
                    <Icon name="send" size={12} /> {testBusy ? "Invio…" : "Invia"}
                  </button>
                </div>
                {testMessage && <p className="mt-2 text-[10px] text-muted-foreground">{testMessage}</p>}
                <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground/70">
                  Il link di disiscrizione viene inserito automaticamente in fondo a ogni email.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- STEP 3 ---------- */}
      {step === 3 && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-border p-6">
            <p className="micro-label mb-4">Riepilogo</p>
            <dl className="grid gap-4 md:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Titolo</dt>
                <dd className="mt-1 text-sm">{title || "—"}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Oggetto</dt>
                <dd className="mt-1 text-sm">{subject || "—"}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Destinatari</dt>
                <dd className="mt-1 text-sm">{audience === "all" ? "Tutti gli iscritti" : `Gruppo: ${audience}`}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Contenuto</dt>
                <dd className="mt-1 text-sm">{blocks.length} blocchi</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-border p-6">
            <p className="micro-label mb-4">Quando inviarla?</p>
            <div className="grid gap-3">
              {(
                [
                  { key: "draft", title: "Salva come bozza", desc: "Nessun invio: la riprendi quando vuoi." },
                  { key: "now", title: "Invia subito", desc: "Parte immediatamente verso tutti i destinatari scelti." },
                  { key: "schedule", title: "Programma l'invio", desc: "Scegli giorno e ora: parte da sola." },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                    mode === m.key ? "border-foreground" : "border-border hover:border-foreground/50"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      mode === m.key ? "border-foreground bg-foreground" : "border-border"
                    )}
                    aria-hidden="true"
                  >
                    {mode === m.key && <span className="h-1.5 w-1.5 rounded-full bg-background" />}
                  </span>
                  <span>
                    <span className="block text-sm">{m.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{m.desc}</span>
                  </span>
                </button>
              ))}
            </div>

            {mode === "schedule" && (
              <div className="mt-4">
                <label className={labelCls}>Giorno e ora dell&apos;invio</label>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  className={cn(inputCls, "appearance-none md:max-w-xs")}
                />
                <p className="mt-1.5 text-[10px] text-muted-foreground/70">
                  L&apos;invio parte entro un minuto dall&apos;orario scelto.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------- Navigazione ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => (step === 1 ? onCancel() : setStep((s) => s - 1))}
          className="flex h-11 items-center gap-2 rounded-full border border-border px-5 text-xs tracking-[0.02em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
        >
          {step === 1 ? "Annulla" : "Indietro"}
        </button>

        {step < 3 ? (
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={step === 1 && (!title.trim() || !subject.trim())}
            className="flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground disabled:opacity-40"
          >
            Avanti <Icon name="arrow-right" size={14} />
          </button>
        ) : (
          <button
            onClick={() => {
              if (mode === "now" && !confirm("Inviare ora la newsletter a tutti i destinatari scelti?")) return;
              void run(mode);
            }}
            disabled={busy}
            className="flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground disabled:opacity-50"
          >
            <Icon name={mode === "now" ? "send" : mode === "schedule" ? "clock" : "check"} size={14} />
            {busy
              ? "Attendi…"
              : mode === "now"
                ? "Invia ora"
                : mode === "schedule"
                  ? "Salva e programma"
                  : "Salva bozza"}
          </button>
        )}
      </div>
    </div>
  );
}
