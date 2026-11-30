import {
  internalActionGeneric as internalAction,
  internalMutationGeneric as internalMutation,
  internalQueryGeneric as internalQuery,
  mutationGeneric as mutation,
  queryGeneric as query,
} from "convex/server";
import { anyApi } from "convex/server";
import { v } from "convex/values";
import { assertGuard, isEmail, sanitizeStr } from "./lib";

/* eslint-disable @typescript-eslint/no-explicit-any --
   I tipi generici di Convex non espongono il DataModel locale (come in newsletter.ts). */

/* =========================================================================
 *  Lead "Analisi preliminare del tuo e-commerce" (ecommerce.andromediaweb.it)
 *
 *  Flusso:
 *   1. /api/analisi (server della landing) → create (mutation con guardia)
 *   2. create inserisce il lead (status=new) e pianifica notify
 *   3. notify (internal action) invia l'email al team via Mailjet (Resend fallback)
 *      e registra l'esito in emailStatus
 *   4. Il backoffice legge list/stats (query con guardia) e aggiorna lo stato
 * ========================================================================= */

/** Fasce di fatturato ammesse: identiche a quelle della landing (content.ts → analysis.revenueOptions). */
const REVENUE_BANDS = [
  "Sotto 5.000 €/mese",
  "5.000–20.000 €/mese",
  "20.000–50.000 €/mese",
  "Oltre 50.000 €/mese",
] as const;

const PHONE_RE = /^\+?[0-9 ().-]{6,24}$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 30;
const DAY = 24 * 60 * 60 * 1000;

/* ========================= Creazione (solo server della landing) ========================= */

export const create = mutation({
  args: {
    guard: v.string(),
    site: v.string(),
    revenue: v.string(),
    difficulty: v.string(),
    goal: v.string(),
    phone: v.string(),
    email: v.string(),
    source: v.string(),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);

    const site = sanitizeStr(args.site, 300);
    const revenue = sanitizeStr(args.revenue, 60);
    const difficulty = sanitizeStr(args.difficulty, 1500);
    const goal = sanitizeStr(args.goal, 1500);
    const phone = sanitizeStr(args.phone, 30);
    const email = sanitizeStr(args.email, 200).toLowerCase();
    const source = sanitizeStr(args.source, 60);

    if (!/^https?:\/\/\S+\.\S+/.test(site)) throw new Error("Sito non valido.");
    if (!(REVENUE_BANDS as readonly string[]).includes(revenue)) throw new Error("Fascia di fatturato non valida.");
    if (difficulty.length < 3 || goal.length < 3) throw new Error("Risposte incomplete.");
    if (!PHONE_RE.test(phone) || phone.replace(/\D/g, "").length < 6) throw new Error("Telefono non valido.");
    if (!isEmail(email)) throw new Error("Email non valida.");
    if (Math.abs(Date.now() - args.createdAt) > 60_000) throw new Error("Richiesta scaduta, riprova.");

    // anti-flood globale
    const recent = await ctx.db
      .query("leads")
      .withIndex("by_created", (q: any) => q.gte("createdAt", Date.now() - RATE_WINDOW_MS))
      .collect();
    if (recent.length >= RATE_MAX) throw new Error("Troppe richieste in arrivo, riprova più tardi.");

    const now = Date.now();
    const id = await ctx.db.insert("leads", {
      site,
      revenue,
      difficulty,
      goal,
      phone,
      email,
      source,
      status: "new",
      emailStatus: "pending",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.scheduler.runAfter(0, anyApi.leads.notify, { id });
    return id;
  },
});

/* ========================= Notifica email al team ========================= */

export const getInternal = internalQuery({
  args: { id: v.id("leads") },
  handler: async (ctx, { id }) => await ctx.db.get(id),
});

export const markEmail = internalMutation({
  args: { id: v.id("leads"), ok: v.boolean(), error: v.optional(v.string()) },
  handler: async (ctx, { id, ok, error }) => {
    await ctx.db.patch(id, {
      emailStatus: ok ? "sent" : "failed",
      emailError: ok ? undefined : sanitizeStr(error ?? "Errore di invio", 300),
    });
  },
});

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function adminUrl(): string {
  return `${(process.env.AW_SITE_ORIGIN ?? "https://www.andromediaweb.it").replace(/\/$/, "")}/admin`;
}

/** Email al team: monocromatica come il resto del brand, una riga per domanda. */
function renderLeadEmail(lead: any): { subject: string; html: string; text: string } {
  const when = new Date(lead.createdAt).toLocaleString("it-IT", { timeZone: "Europe/Rome" });
  const rows: Array<[string, string]> = [
    ["1. Sito dell'e-commerce", lead.site],
    ["2. Fatturato mensile indicativo", lead.revenue],
    ["3. Principale difficoltà", lead.difficulty],
    ["4. Obiettivo di crescita", lead.goal],
    ["5. Telefono", lead.phone],
    ["5. Email", lead.email],
  ];
  const subject = `Nuova analisi preliminare — ${lead.site.replace(/^https?:\/\//, "")} (${lead.revenue})`;
  const html = `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Helvetica,Arial,sans-serif;color:#0b0b0b">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e5e5e5;border-radius:16px">
        <tr><td style="padding:32px 32px 8px">
          <p style="margin:0;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:#7a7a7a">Analisi preliminare · ${esc(lead.source)}</p>
          <h1 style="margin:12px 0 0;font-size:24px;line-height:1.2;font-weight:600">Nuovo sondaggio compilato</h1>
          <p style="margin:8px 0 0;font-size:13px;color:#7a7a7a">Ricevuto il ${esc(when)}</p>
        </td></tr>
        <tr><td style="padding:16px 32px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            ${rows
              .map(
                ([k, val]) => `<tr><td style="padding:14px 0;border-top:1px solid #ededed">
              <p style="margin:0;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#7a7a7a">${esc(k)}</p>
              <p style="margin:6px 0 0;font-size:15px;line-height:1.5;white-space:pre-line">${esc(val)}</p>
            </td></tr>`
              )
              .join("")}
          </table>
        </td></tr>
        <tr><td style="padding:8px 32px 32px">
          <a href="${esc(adminUrl())}" style="display:inline-block;background:#0b0b0b;color:#ffffff;text-decoration:none;font-size:13px;padding:12px 22px;border-radius:999px">Apri nel backoffice</a>
          <p style="margin:16px 0 0;font-size:12px;color:#7a7a7a">Rispondi a questa email per scrivere direttamente a ${esc(lead.email)}.</p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#9a9a9a">Andromedia Web — The future is now</p>
    </td></tr>
  </table>
</body></html>`;
  const text = [
    "Nuovo sondaggio \"Analisi preliminare del tuo e-commerce\"",
    `Ricevuto il ${when} da ${lead.source}`,
    "",
    ...rows.map(([k, val]) => `${k}: ${val}`),
    "",
    `Backoffice: ${adminUrl()}`,
  ].join("\n");
  return { subject, html, text };
}

/** "Nome <email@dominio>" → { name, email } (stesso formato di AW_EMAIL_FROM). */
function parseFrom(raw: string): { email: string; name?: string } {
  const m = raw.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { email: m[2].trim(), ...(m[1].trim() ? { name: m[1].trim() } : {}) };
  return { email: raw.trim() };
}

/** Invio transazionale (senza intestazioni di disiscrizione: non è una newsletter). */
async function sendNotification(opts: { to: string[]; subject: string; html: string; text: string; replyTo: string }): Promise<void> {
  const fromRaw = process.env.AW_EMAIL_FROM ?? "Andromedia Web <studio@andromediaweb.it>";
  const mjKey = process.env.MAILJET_API_KEY ?? "";
  const mjSecret = process.env.MAILJET_API_SECRET ?? "";
  const resendKey = process.env.RESEND_API_KEY ?? "";

  if (mjKey && mjSecret) {
    const from = parseFrom(fromRaw);
    const res = await fetch("https://api.mailjet.com/v3.1/send", {
      method: "POST",
      headers: { Authorization: `Basic ${btoa(`${mjKey}:${mjSecret}`)}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        Messages: [
          {
            From: { Email: from.email, ...(from.name ? { Name: from.name } : {}) },
            To: opts.to.map((Email) => ({ Email })),
            ReplyTo: { Email: opts.replyTo },
            Subject: opts.subject,
            TextPart: opts.text,
            HTMLPart: opts.html,
          },
        ],
      }),
    });
    const raw = await res.text();
    if (!res.ok) throw new Error(`Mailjet: HTTP ${res.status} ${raw.slice(0, 240)}`);
    let data: any = null;
    try {
      data = JSON.parse(raw);
    } catch {
      /* status già verificato */
    }
    const msg = data?.Messages?.[0];
    if (msg && msg.Status !== "success") {
      const detail = (msg.Errors ?? []).map((e: any) => e.ErrorMessage).filter(Boolean).join("; ");
      throw new Error(`Mailjet: invio rifiutato — ${detail || "errore sconosciuto"}`);
    }
    return;
  }
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: fromRaw, to: opts.to, reply_to: opts.replyTo, subject: opts.subject, html: opts.html, text: opts.text }),
    });
    if (!res.ok) throw new Error(`Resend: ${res.status} ${(await res.text()).slice(0, 240)}`);
    return;
  }
  throw new Error("Invio email non configurato: imposta MAILJET_API_KEY e MAILJET_API_SECRET nel deployment Convex.");
}

/** Destinatari: AW_LEADS_NOTIFY_TO (separati da virgola) oppure toni@andromediaweb.it. */
function recipients(): string[] {
  const list = (process.env.AW_LEADS_NOTIFY_TO ?? "toni@andromediaweb.it")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(isEmail);
  return list.length ? list.slice(0, 5) : ["toni@andromediaweb.it"];
}

export const notify = internalAction({
  args: { id: v.id("leads") },
  handler: async (ctx, { id }) => {
    const lead = (await ctx.runQuery(anyApi.leads.getInternal, { id })) as any;
    if (!lead) return null;
    try {
      const mail = renderLeadEmail(lead);
      await sendNotification({ to: recipients(), replyTo: lead.email, ...mail });
      await ctx.runMutation(anyApi.leads.markEmail, { id, ok: true });
    } catch (err) {
      await ctx.runMutation(anyApi.leads.markEmail, {
        id,
        ok: false,
        error: err instanceof Error ? err.message : "Errore di invio",
      });
    }
    return null;
  },
});

/* ========================= Backoffice (letture e scritture con guardia) ========================= */

/** Elenco lead: protetto, contiene dati personali. */
export const list = query({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    return await ctx.db.query("leads").withIndex("by_created").order("desc").take(500);
  },
});

/** Metriche per il centro di controllo + conteggio notifiche non lette. */
export const stats = query({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    const all = (await ctx.db.query("leads").withIndex("by_created").order("desc").take(5000)) as any[];
    const now = Date.now();
    const byRevenue = REVENUE_BANDS.map((label) => ({ label, count: all.filter((l) => l.revenue === label).length }));
    // ultimi 30 giorni, un punto al giorno (fuso Europe/Rome)
    const days: Array<{ day: string; count: number }> = [];
    const fmt = (t: number) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
    for (let i = 29; i >= 0; i--) days.push({ day: fmt(now - i * DAY), count: 0 });
    const index = new Map(days.map((d, i) => [d.day, i]));
    for (const l of all) {
      const i = index.get(fmt(l.createdAt));
      if (i !== undefined) days[i].count++;
    }
    const contacted = all.filter((l) => l.status === "contacted").length;
    return {
      total: all.length,
      unread: all.filter((l) => l.status === "new").length,
      last7: all.filter((l) => l.createdAt >= now - 7 * DAY).length,
      last30: all.filter((l) => l.createdAt >= now - 30 * DAY).length,
      contacted,
      contactRate: all.length ? Math.round((contacted / all.length) * 100) : 0,
      emailFailed: all.filter((l) => l.emailStatus === "failed").length,
      byRevenue,
      daily: days,
    };
  },
});

export const setStatus = mutation({
  args: {
    guard: v.string(),
    id: v.id("leads"),
    status: v.union(v.literal("new"), v.literal("read"), v.literal("contacted")),
  },
  handler: async (ctx, { guard, id, status }) => {
    assertGuard(guard);
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
  },
});

/** Segna come lette tutte le notifiche nuove. */
export const markAllRead = mutation({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    const unread = await ctx.db.query("leads").withIndex("by_status", (q: any) => q.eq("status", "new")).collect();
    const now = Date.now();
    for (const l of unread) await ctx.db.patch(l._id, { status: "read", updatedAt: now });
    return unread.length;
  },
});

/** Reinvia l'email di notifica (es. dopo aver sistemato Mailjet). */
export const resendNotify = mutation({
  args: { guard: v.string(), id: v.id("leads") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    await ctx.db.patch(id, { emailStatus: "pending", emailError: undefined });
    await ctx.scheduler.runAfter(0, anyApi.leads.notify, { id });
  },
});

export const remove = mutation({
  args: { guard: v.string(), id: v.id("leads") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    await ctx.db.delete(id);
  },
});
