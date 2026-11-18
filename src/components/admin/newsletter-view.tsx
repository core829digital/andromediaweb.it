"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import {
  newsCampaignDuplicate,
  newsCampaignRemove,
  newsCampaignUnschedule,
  newsList,
  newsSubscriberAdd,
  newsSubscriberRemove,
} from "@/app/admin/newsletter-actions";
import {
  STATUS_META,
  formatDateTime,
  type Campaign,
  type Subscriber,
} from "./newsletter-types";
import { NewsletterWizard } from "./newsletter-wizard";

const inputCls =
  "h-11 w-full rounded-xl border border-border bg-transparent px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground";

export function NewsletterView({ email }: { email: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  /** undefined = lista, null = nuova campagna, Campaign = modifica */
  const [editing, setEditing] = useState<Campaign | null | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const r = await newsList();
      if (!r.ok) throw new Error(r.error ?? "Errore di caricamento.");
      setCampaigns(r.campaigns ?? []);
      setSubscribers(r.subscribers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore di caricamento.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const active = campaigns.some(
    (c) => c.status === "sending" || c.status === "scheduled"
  );
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [active, load]);

  const groups = useMemo(() => {
    const set = new Set<string>();
    for (const s of subscribers) {
      if (s.status === "subscribed" && s.group && s.group.trim()) set.add(s.group.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [subscribers]);

  const subscribedCount = subscribers.filter((s) => s.status === "subscribed").length;

  async function action(
    id: string,
    fn: () => Promise<{ ok: boolean; error?: string }>,
    successMessage: string
  ) {
    setBusyId(id);
    setMessage("");
    setError("");
    try {
      const r = await fn();
      if (!r.ok) throw new Error(r.error ?? "Operazione non riuscita.");
      setMessage(successMessage);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operazione non riuscita.");
    } finally {
      setBusyId(null);
    }
  }

  if (editing !== undefined) {
    return (
      <NewsletterWizard
        campaign={editing}
        groups={groups}
        defaultTestEmail={email}
        onCancel={() => setEditing(undefined)}
        onDone={(msg) => {
          setEditing(undefined);
          setMessage(msg);
          void load();
        }}
      />
    );
  }

  return (
    <div className="space-y-10">
      {/* Intestazione */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="micro-label">Newsletter</p>
          <h2 className="mt-1 font-heading text-2xl">Campagne e iscritti</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {subscribedCount} iscritti attivi · {campaigns.length} campagne
          </p>
        </div>
        <button
          onClick={() => setEditing(null)}
          className="flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground"
        >
          <Icon name="plus" size={14} /> Creare una nuova newsletter
        </button>
      </div>

      {message && (
        <p className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs">
          <Icon name="check" size={13} /> {message}
        </p>
      )}
      {error && (
        <p className="flex items-center gap-2 rounded-xl border border-destructive/40 px-4 py-2.5 text-xs text-destructive">
          <Icon name="close" size={13} /> {error}
        </p>
      )}

      {/* Campagne */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="micro-label">Campagne</h3>
          <button
            onClick={() => void load()}
            className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Aggiorna
          </button>
        </div>

        {loading && <p className="text-sm text-muted-foreground">Caricamento…</p>}

        {!loading && campaigns.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="text-sm text-muted-foreground">
              Nessuna campagna ancora. Creane una con il pulsante qui sopra.
            </p>
          </div>
        )}

        {campaigns.map((c) => {
          const meta = STATUS_META[c.status];
          const editable = c.status === "draft" || c.status === "scheduled";
          return (
            <div key={c._id} className="rounded-2xl border border-border p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{c.title}</p>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[9px] uppercase tracking-[0.18em]",
                        meta.className
                      )}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{c.subject}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {editable && (
                    <button
                      title="Modifica"
                      onClick={() => setEditing(c)}
                      className="flex h-8 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                    >
                      <Icon name="edit" size={13} />
                    </button>
                  )}
                  <button
                    title="Duplica"
                    disabled={busyId === c._id}
                    onClick={() =>
                      void action(
                        c._id,
                        () => newsCampaignDuplicate(c._id),
                        "Campagna duplicata"
                      )
                    }
                    className="flex h-8 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-40"
                  >
                    <Icon name="node" size={13} />
                  </button>
                  <button
                    title="Elimina"
                    disabled={busyId === c._id}
                    onClick={() => {
                      if (
                        !confirm(
                          `Eliminare definitivamente la campagna "${c.title}"? L'operazione non si può annullare.`
                        )
                      )
                        return;
                      void action(
                        c._id,
                        () => newsCampaignRemove(c._id),
                        "Campagna eliminata"
                      );
                    }}
                    className="flex h-8 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-40"
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                <span>
                  {c.status === "scheduled"
                    ? `Programmata: ${formatDateTime(c.scheduledAt)}`
                    : c.status === "sent" || c.status === "partial"
                      ? `Inviata: ${formatDateTime(c.sentAt)}`
                      : `Creata: ${formatDateTime(c.createdAt)}`}
                </span>
                {c.status === "sending" && (
                  <span className="text-foreground">
                    {c.sentCount}/{c.totalCount} inviate
                    {c.failedCount > 0 ? ` · ${c.failedCount} errori` : ""}
                  </span>
                )}
                {(c.status === "sent" || c.status === "partial") && (
                  <span>
                    {c.sentCount} inviate
                    {c.failedCount > 0 ? ` · ${c.failedCount} errori` : ""}
                  </span>
                )}
                <span>{c.audience === "all" ? "Tutti gli iscritti" : `Gruppo: ${c.audience}`}</span>
                <span>{c.blocks.length} blocchi</span>
              </div>

              {c.status === "scheduled" && (
                <button
                  onClick={() =>
                    void action(
                      c._id,
                      () => newsCampaignUnschedule(c._id),
                      "Programmazione annullata: la campagna è tornata in bozza"
                    )
                  }
                  disabled={busyId === c._id}
                  className="mt-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground disabled:opacity-40"
                >
                  Annulla programmazione
                </button>
              )}

              {c.lastError && (
                <p className="mt-3 rounded-xl border border-destructive/30 px-3 py-2 text-[10px] text-destructive">
                  {c.lastError}
                </p>
              )}
            </div>
          );
        })}
      </section>

      {/* Iscritti */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="micro-label">Iscritti</h3>
          <span className="font-mono text-[10px] text-muted-foreground">
            {subscribedCount}/{subscribers.length} attivi
          </span>
        </div>

        <SubscriberForm
          onAdded={(msg) => {
            setMessage(msg);
            void load();
          }}
          onError={setError}
        />

        {subscribers.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                  <th className="px-4 py-3 font-normal">Email</th>
                  <th className="px-4 py-3 font-normal">Nome</th>
                  <th className="px-4 py-3 font-normal">Gruppo</th>
                  <th className="px-4 py-3 font-normal">Stato</th>
                  <th className="px-4 py-3 font-normal">Iscritto</th>
                  <th className="px-4 py-3 font-normal text-right">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s._id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3 font-mono text-[11px]">{s.email}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{s.name ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{s.group ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[9px] uppercase tracking-[0.18em]",
                          s.status === "subscribed"
                            ? "border-foreground text-foreground"
                            : "border-border text-muted-foreground"
                        )}
                      >
                        {s.status === "subscribed" ? "Attivo" : "Disiscritto"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-muted-foreground">
                      {formatDateTime(s.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        title="Rimuovi"
                        disabled={busyId === s._id}
                        onClick={() => {
                          if (!confirm(`Rimuovere ${s.email} dagli iscritti?`)) return;
                          void action(
                            s._id,
                            () => newsSubscriberRemove(s._id),
                            "Iscritto rimosso"
                          );
                        }}
                        className="inline-flex h-8 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-40"
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && subscribers.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nessun iscritto: aggiungi il primo qui sopra o attendi le iscrizioni dal sito.
          </p>
        )}
      </section>
    </div>
  );
}

/* ========================= Form di aggiunta iscritto ========================= */

function SubscriberForm({
  onAdded,
  onError,
}: {
  onAdded: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    onError("");
    try {
      const r = await newsSubscriberAdd({ email, name, group });
      if (!r.ok) throw new Error(r.error ?? "Inserimento non riuscito.");
      setEmail("");
      setName("");
      setGroup("");
      onAdded("Iscritto aggiunto");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Inserimento non riuscito.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-2xl border border-border p-4 md:grid-cols-[1fr_1fr_1fr_auto]"
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="email@esempio.it"
        className={inputCls}
      />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nome (facoltativo)"
        className={inputCls}
      />
      <input
        value={group}
        onChange={(e) => setGroup(e.target.value)}
        placeholder="Gruppo (facoltativo)"
        className={inputCls}
      />
      <button
        type="submit"
        disabled={busy}
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground disabled:opacity-50"
      >
        <Icon name="plus" size={13} /> {busy ? "Aggiungo…" : "Aggiungi"}
      </button>
    </form>
  );
}
