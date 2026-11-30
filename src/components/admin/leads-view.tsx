"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { StatCard, HBars } from "./charts";
import { STATUS_LABEL, type Lead, type LeadStats, type LeadStatus } from "./leads-types";
import { Icon } from "@/components/icons";
import {
  leadsList,
  leadsStats,
  leadSetStatus,
  leadsMarkAllRead,
  leadResendNotify,
  leadRemove,
} from "@/app/admin/leads-actions";
import { cn } from "@/lib/utils";

type Filter = "all" | LeadStatus;

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: "all", label: "Tutte" },
  { key: "new", label: "Nuove" },
  { key: "read", label: "Lette" },
  { key: "contacted", label: "Contattate" },
];

const pill =
  "h-9 rounded-full border px-4 text-xs tracking-[0.02em] transition-colors";
const iconBtn =
  "flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-50";

/** Barre verticali giornaliere (30 giorni), stesso linguaggio delle HBars. */
function DailyBars({ data }: { data: LeadStats["daily"] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <figure>
      <div className="flex h-40 items-end gap-1" role="img" aria-label="Analisi ricevute negli ultimi 30 giorni">
        {data.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end" title={`${d.day}: ${d.count}`}>
            <div
              className={cn("w-full rounded-full transition-all duration-700", d.count ? "bg-foreground" : "bg-muted")}
              style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-3 flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>{data[0]?.day.slice(5)}</span>
        <span>max {max}/giorno</span>
        <span>{data[data.length - 1]?.day.slice(5)}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Centro di controllo dei sondaggi "Analisi preliminare del tuo e-commerce":
 * metriche, notifiche non lette, stato di ogni lead ed esito dell'email al team.
 */
export function LeadsView({ onChange }: { onChange?: () => void }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  /** Applica i dati letti dal server (sempre in callback asincrona, mai nel corpo dell'effetto). */
  const apply = useCallback((l: Awaited<ReturnType<typeof leadsList>>, st: Awaited<ReturnType<typeof leadsStats>>) => {
    if (l.ok) setLeads(l.data ?? []);
    if (st.ok) setStats(st.data ?? null);
    if (!l.ok) setNotice(`Errore: ${l.error}`);
    setLoading(false);
  }, []);

  const load = useCallback(() => Promise.all([leadsList(), leadsStats()]).then(([l, st]) => apply(l, st)), [apply]);

  useEffect(() => {
    let alive = true;
    Promise.all([leadsList(), leadsStats()]).then(([l, st]) => {
      if (alive) apply(l, st);
    });
    return () => {
      alive = false;
    };
  }, [apply]);

  async function run(id: string, fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) {
    setBusy(id);
    const r = await fn();
    setNotice(r.ok ? okMsg : `Errore: ${r.error}`);
    if (r.ok) {
      await load();
      onChange?.();
    }
    setBusy(null);
  }

  const visible = useMemo(() => (filter === "all" ? leads : leads.filter((l) => l.status === filter)), [leads, filter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-heading text-2xl">Analisi e-commerce — {stats?.total ?? leads.length}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => run("all", leadsMarkAllRead, "Notifiche segnate come lette")}
            disabled={busy !== null || !stats?.unread}
            className={cn(pill, "flex items-center gap-2 border-border text-muted-foreground hover:border-foreground hover:text-foreground disabled:opacity-50")}
          >
            <Icon name="check" size={12} /> Segna tutte come lette
          </button>
          <button
            onClick={() => {
              setLoading(true);
              void load();
            }}
            className={cn(pill, "flex items-center gap-2 border-border text-muted-foreground hover:border-foreground hover:text-foreground")}
          >
            <Icon name="evolve" size={12} /> Aggiorna
          </button>
        </div>
      </div>

      {notice && (
        <p className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs" role="status">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="micro-label p-16 text-center">Caricamento analisi…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Da leggere" value={stats?.unread ?? 0} hint="notifiche nuove" className={stats?.unread ? "border-foreground" : undefined} />
            <StatCard label="Ultimi 7 giorni" value={stats?.last7 ?? 0} hint={`${stats?.last30 ?? 0} negli ultimi 30`} />
            <StatCard label="Contattate" value={`${stats?.contactRate ?? 0}%`} hint={`${stats?.contacted ?? 0} su ${stats?.total ?? 0}`} />
            <StatCard
              label="Email al team"
              value={stats?.emailFailed ? `${stats.emailFailed} ${stats.emailFailed === 1 ? "errore" : "errori"}` : "OK"}
              hint="notifiche a toni@andromediaweb.it"
              className={stats?.emailFailed ? "border-destructive" : undefined}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border p-6">
              <p className="micro-label mb-6">Analisi ricevute — 30 giorni</p>
              {stats && <DailyBars data={stats.daily} />}
            </div>
            <div className="rounded-2xl border border-border p-6">
              <p className="micro-label mb-6">Fatturato mensile dichiarato</p>
              <HBars items={stats?.byRevenue ?? []} emptyLabel="Nessuna analisi ricevuta." />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const count = f.key === "all" ? leads.length : leads.filter((l) => l.status === f.key).length;
              return (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    pill,
                    filter === f.key ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label} · {count}
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              Nessuna analisi in questo elenco.
            </p>
          ) : (
            <div className="space-y-4">
              {visible.map((l) => (
                <article
                  key={l._id}
                  className={cn("rounded-2xl border p-5 md:p-6", l.status === "new" ? "border-foreground" : "border-border")}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {l.status === "new" && <span className="h-2 w-2 rounded-full bg-foreground" aria-hidden="true" />}
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {new Date(l.createdAt).toLocaleString("it-IT")} — {l.source}
                    </span>
                    <span className="rounded-full border border-border px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em]">
                      {STATUS_LABEL[l.status]}
                    </span>
                    {l.emailStatus === "failed" && (
                      <span className="rounded-full border border-destructive px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-destructive" title={l.emailError}>
                        Email non inviata
                      </span>
                    )}
                    {l.emailStatus === "pending" && (
                      <span className="rounded-full border border-border px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                        Email in invio
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <a
                        href={l.site}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 font-heading text-lg hover:underline"
                      >
                        {l.site.replace(/^https?:\/\//, "")} <Icon name="external" size={13} />
                      </a>
                      <p className="mt-1 text-sm text-muted-foreground">{l.revenue}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className={iconBtn} title={`Chiama ${l.phone}`} aria-label={`Chiama ${l.phone}`}>
                        <Icon name="phone" size={13} />
                      </a>
                      <a href={`mailto:${l.email}`} className={iconBtn} title={`Scrivi a ${l.email}`} aria-label={`Scrivi a ${l.email}`}>
                        <Icon name="mail" size={13} />
                      </a>
                      {l.status === "new" && (
                        <button
                          disabled={busy !== null}
                          onClick={() => run(l._id, () => leadSetStatus(l._id, "read"), "Segnata come letta")}
                          className={iconBtn}
                          title="Segna come letta"
                          aria-label="Segna come letta"
                        >
                          <Icon name="eye" size={13} />
                        </button>
                      )}
                      {l.status !== "contacted" ? (
                        <button
                          disabled={busy !== null}
                          onClick={() => run(l._id, () => leadSetStatus(l._id, "contacted"), "Segnata come contattata")}
                          className={iconBtn}
                          title="Segna come contattata"
                          aria-label="Segna come contattata"
                        >
                          <Icon name="check" size={13} />
                        </button>
                      ) : (
                        <button
                          disabled={busy !== null}
                          onClick={() => run(l._id, () => leadSetStatus(l._id, "read"), "Stato riportato a letta")}
                          className={cn(iconBtn, "border-foreground bg-foreground text-background hover:text-background")}
                          title="Contattata — clic per annullare"
                          aria-label="Annulla stato contattata"
                        >
                          <Icon name="check" size={13} />
                        </button>
                      )}
                      {l.emailStatus === "failed" && (
                        <button
                          disabled={busy !== null}
                          onClick={() => run(l._id, () => leadResendNotify(l._id), "Email di notifica rimessa in coda")}
                          className={iconBtn}
                          title="Reinvia email al team"
                          aria-label="Reinvia email al team"
                        >
                          <Icon name="send" size={13} />
                        </button>
                      )}
                      <button
                        disabled={busy !== null}
                        onClick={() => {
                          if (confirm("Eliminare definitivamente questa analisi?")) void run(l._id, () => leadRemove(l._id), "Analisi eliminata");
                        }}
                        className={cn(iconBtn, "hover:border-destructive hover:text-destructive")}
                        title="Elimina"
                        aria-label="Elimina"
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    </div>
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-border pt-5 md:grid-cols-2">
                    <div>
                      <dt className="micro-label">Principale difficoltà</dt>
                      <dd className="mt-1.5 whitespace-pre-line text-sm">{l.difficulty}</dd>
                    </div>
                    <div>
                      <dt className="micro-label">Obiettivo di crescita</dt>
                      <dd className="mt-1.5 whitespace-pre-line text-sm">{l.goal}</dd>
                    </div>
                    <div>
                      <dt className="micro-label">Telefono</dt>
                      <dd className="mt-1.5 font-mono text-xs">{l.phone}</dd>
                    </div>
                    <div>
                      <dt className="micro-label">Email</dt>
                      <dd className="mt-1.5 font-mono text-xs">{l.email}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
