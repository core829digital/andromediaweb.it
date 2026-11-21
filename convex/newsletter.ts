import {
  actionGeneric as action,
  internalActionGeneric as internalAction,
  internalMutationGeneric as internalMutation,
  internalQueryGeneric as internalQuery,
  mutationGeneric as mutation,
  queryGeneric as query,
} from "convex/server";
import { anyApi } from "convex/server";
import { v } from "convex/values";
import { assertGuard, isEmail, isHttpUrl, sanitizeStr, sha256Hex } from "./lib";

/* eslint-disable @typescript-eslint/no-explicit-any --
   I tipi generici di Convex (mutationGeneric/actionGeneric) non espongono il
   DataModel locale: i pochi `any` sono confinati a helper interni e cast. */

/* =========================================================================
 *  Newsletter: campagne, iscritti, invio a lotti con stato in tempo reale.
 *
 *  Pipeline di invio:
 *   1. startCampaign (mutation)  → crea le consegne "pending" + status=sending
 *   2. sendBatch (internal action, richiamata da sola) → invia 25 email per giro
 *   3. markDeliveries (internal mutation) → aggiorna conteggi
 *   4. finishIfDone (internal mutation) → status=sent | partial
 *  La programmazione usa il cron ogni minuto (dispatchDue).
 * ========================================================================= */

const MAX_RECIPIENTS = 2000;
const BATCH_SIZE = 25;
const BATCH_PAUSE_MS = 1200;

/* ========================= Blocchi del builder ========================= */

const blockValidator = v.object({
  type: v.union(
    v.literal("heading"),
    v.literal("text"),
    v.literal("image"),
    v.literal("button"),
    v.literal("divider"),
    v.literal("spacer")
  ),
  text: v.optional(v.string()),
  url: v.optional(v.string()),
  alt: v.optional(v.string()),
  caption: v.optional(v.string()),
  color: v.optional(v.string()),
  size: v.optional(v.number()),
});

type Block = {
  type: string;
  text?: string;
  url?: string;
  alt?: string;
  caption?: string;
  color?: string;
  size?: number;
};

/* ========================= Utility ========================= */

function siteUrl(): string {
  return (process.env.AW_SITE_ORIGIN ?? "https://andromediaweb.it").replace(/\/$/, "");
}

function makeToken(seed: string): string {
  return sha256Hex(`${seed}:${Date.now()}:${Math.random()}`).slice(0, 32);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function personalize(s: string, name?: string): string {
  return s.replace(/\{\{\s*nome\s*\}\}/gi, name && name.trim() ? name.trim() : "amico");
}

const ALLOWED_COLORS = ["#0B0B0B", "#E8503A", "#1F6FEB", "#0F7B4F", "#7A5AF8"];

function safeColor(c?: string): string {
  return c && ALLOWED_COLORS.includes(c) ? c : ALLOWED_COLORS[0];
}

/* ========================= Renderer email ========================= */

/**
 * HTML email-safe (tabelle + stili inline), coerente col sito: bianco/nero,
 * tipografia di sistema, pulsanti a pillola. Niente immagini remote obbligatorie.
 */
export function renderEmail(opts: {
  subject: string;
  previewText?: string;
  blocks: Block[];
  unsubscribeUrl: string;
  recipientName?: string;
}): string {
  const preheader = escapeHtml(opts.previewText ?? opts.subject);

  const body = opts.blocks
    .slice(0, 60)
    .map((b) => {
      switch (b.type) {
        case "heading":
          return `<h2 style="margin:28px 0 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:22px;line-height:1.25;letter-spacing:-0.02em;color:#0b0b0b;font-weight:600;">${escapeHtml(
            personalize(b.text ?? "", opts.recipientName)
          )}</h2>`;
        case "text": {
          const paragraphs = personalize(b.text ?? "", opts.recipientName)
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean);
          return paragraphs
            .map(
              (p) =>
                `<p style="margin:14px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#333333;">${escapeHtml(
                  p
                ).replace(/\n/g, "<br />")}</p>`
            )
            .join("");
        }
        case "image": {
          if (!b.url || !isHttpUrl(b.url)) return "";
          return `<div style="margin:22px 0;text-align:center;"><img src="${escapeHtml(
            b.url
          )}" alt="${escapeHtml(b.alt ?? "")}" style="max-width:100%;height:auto;border-radius:14px;border:0;display:block;margin:0 auto;" />${
            b.caption
              ? `<p style="margin:8px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;color:#8a8a8a;">${escapeHtml(
                  b.caption
                )}</p>`
              : ""
          }</div>`;
        }
        case "button": {
          if (!b.url || !isHttpUrl(b.url)) return "";
          return `<div style="margin:26px 0;text-align:center;"><a href="${escapeHtml(
            b.url
          )}" style="display:inline-block;background:${safeColor(
            b.color
          )};color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;letter-spacing:0.02em;text-decoration:none;padding:14px 28px;border-radius:999px;">${escapeHtml(
            personalize(b.text ?? "Scopri di più", opts.recipientName)
          )}</a></div>`;
        }
        case "divider":
          return `<hr style="border:0;border-top:1px solid #e6e6e6;margin:28px 0;" />`;
        case "spacer": {
          const h = b.size === 40 ? 40 : b.size === 16 ? 16 : 28;
          return `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`;
        }
        default:
          return "";
      }
    })
    .join("");

  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(opts.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f2;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 34px 18px;border-bottom:1px solid #eeeeee;">
              <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:0.32em;text-transform:uppercase;color:#0b0b0b;font-weight:600;">Andromedia Web</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 34px 30px;">
              ${body}
            </td>
          </tr>
          <tr>
            <td style="padding:22px 34px;border-top:1px solid #eeeeee;background:#fafaf8;">
              <p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#777777;">Ricevi questa email perché sei iscritto alla newsletter di Andromedia Web.</p>
              <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#777777;">
                <a href="${escapeHtml(
                  opts.unsubscribeUrl
                )}" style="color:#0b0b0b;text-decoration:underline;">Disiscriviti</a>
                &nbsp;·&nbsp;
                <a href="${escapeHtml(siteUrl())}" style="color:#0b0b0b;text-decoration:underline;">andromediaweb.it</a>
              </p>
              <p style="margin:10px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:10px;line-height:1.6;color:#9a9a9a;">Andromedia Web — P. IVA 01895490393 · Privacy Policy: ${escapeHtml(
                siteUrl()
              )}/privacy-policy</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderText(opts: { subject: string; blocks: Block[]; unsubscribeUrl: string }): string {
  const lines: string[] = [];
  for (const b of opts.blocks) {
    if (b.type === "heading" || b.type === "text") {
      if (b.text) lines.push(b.text.trim(), "");
    } else if (b.type === "button" && b.url) {
      lines.push(`${b.text ?? "Scopri di più"}: ${b.url}`, "");
    } else if (b.type === "image" && b.caption) {
      lines.push(b.caption, "");
    }
  }
  lines.push("", "—", "Ricevi questa email perché sei iscritto alla newsletter di Andromedia Web.");
  lines.push(`Disiscriviti: ${opts.unsubscribeUrl}`);
  return lines.join("\n");
}

/* ========================= Invio via provider HTTP ========================= */

/** "Nome <email@dominio>" oppure "email@dominio" → { name, email }. */
function parseFrom(raw: string): { email: string; name?: string } {
  const match = raw.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) {
    const name = match[1].trim();
    return { email: match[2].trim(), ...(name ? { name } : {}) };
  }
  return { email: raw.trim() };
}

/** Mailjet v3.1 Send API (Basic auth: API Key + Secret Key). */
async function sendViaMailjet(
  opts: { to: string; subject: string; html: string; text: string; unsubscribeUrl: string },
  fromRaw: string,
  apiKey: string,
  apiSecret: string
): Promise<void> {
  const from = parseFrom(fromRaw);
  const res = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${apiKey}:${apiSecret}`)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      SandboxMode: false,
      Messages: [
        {
          From: { Email: from.email, ...(from.name ? { Name: from.name } : {}) },
          To: [{ Email: opts.to }],
          Subject: opts.subject,
          TextPart: opts.text,
          HTMLPart: opts.html,
          Headers: {
            "List-Unsubscribe": `<${opts.unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        },
      ],
    }),
  });

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`Mailjet: HTTP ${res.status} ${raw.slice(0, 260)}`);
  }
  let data: any = null;
  try {
    data = JSON.parse(raw);
  } catch {
    /* risposta non JSON: sotto controllo dello status */
  }
  const message = data?.Messages?.[0];
  if (message && message.Status !== "success") {
    const detail = (message.Errors ?? [])
      .map((e: any) => [e.ErrorIdentifier, e.ErrorMessage].filter(Boolean).join(": "))
      .join("; ");
    throw new Error(`Mailjet: invio rifiutato — ${detail || "errore sconosciuto"}`);
  }
}

/** Resend (fallback, se configurato al posto di Mailjet). */
async function sendViaResend(
  opts: { to: string; subject: string; html: string; text: string; unsubscribeUrl: string },
  from: string,
  apiKey: string
): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      headers: {
        "List-Unsubscribe": `<${opts.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 280);
    throw new Error(`Provider email: ${res.status} ${detail}`);
  }
}

async function sendViaProvider(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}): Promise<void> {
  const mailjetKey = process.env.MAILJET_API_KEY ?? "";
  const mailjetSecret = process.env.MAILJET_API_SECRET ?? "";
  const resendKey = process.env.RESEND_API_KEY ?? "";
  const from = process.env.AW_EMAIL_FROM ?? "Andromedia Web <studio@andromediaweb.it>";

  if (mailjetKey && mailjetSecret) {
    await sendViaMailjet(opts, from, mailjetKey, mailjetSecret);
    return;
  }
  if (resendKey) {
    await sendViaResend(opts, from, resendKey);
    return;
  }
  throw new Error(
    "Invio email non configurato: imposta MAILJET_API_KEY e MAILJET_API_SECRET nel deployment Convex (npx convex env set MAILJET_API_KEY ... --prod)."
  );
}

/* ========================= Query protette (solo server Next) ========================= */

/** Elenco campagne: protetto, contiene bozze e contenuti non pubblici. */
export const listCampaigns = query({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    return await ctx.db.query("campaigns").withIndex("by_created").order("desc").take(200);
  },
});

/** Elenco iscritti: protetto, contiene dati personali e token di disiscrizione. */
export const listSubscribers = query({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    return await ctx.db.query("subscribers").withIndex("by_created").order("desc").take(2000);
  },
});

/** Anteprima HTML: stessa funzione usata per l'invio reale (un solo renderer). */
export const previewHtml = query({
  args: {
    guard: v.string(),
    subject: v.string(),
    previewText: v.optional(v.string()),
    blocks: v.array(blockValidator),
  },
  handler: async (_ctx, args) => {
    assertGuard(args.guard);
    const html = renderEmail({
      subject: sanitizeStr(args.subject, 200) || "Anteprima newsletter",
      previewText: args.previewText ? sanitizeStr(args.previewText, 200) : undefined,
      blocks: args.blocks,
      unsubscribeUrl: `${siteUrl()}/newsletter/disiscrizione?token=anteprima`,
      recipientName: "Mario",
    });
    return { html };
  },
});

/* ========================= Iscritti ========================= */

/** Chiamata SOLO dal server Next (form pubblico, aggiunta manuale) con guardia. */
export const subscribe = mutation({
  args: {
    guard: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    group: v.optional(v.string()),
    source: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const email = sanitizeStr(args.email, 200).toLowerCase();
    if (!isEmail(email)) throw new Error("Email non valida.");
    const name = args.name ? sanitizeStr(args.name, 120) : undefined;
    const group = args.group ? sanitizeStr(args.group, 60) : undefined;
    const source = args.source ? sanitizeStr(args.source, 60) : "backoffice";
    const now = Date.now();

    const existing = await ctx.db
      .query("subscribers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (existing) {
      if (existing.status !== "subscribed") {
        await ctx.db.patch(existing._id, {
          status: "subscribed",
          ...(name !== undefined ? { name } : {}),
          ...(group !== undefined ? { group } : {}),
          updatedAt: now,
        });
      }
      return { status: existing.status === "subscribed" ? "already" : "reactivated" };
    }

    await ctx.db.insert("subscribers", {
      email,
      ...(name !== undefined ? { name } : {}),
      ...(group !== undefined ? { group } : {}),
      status: "subscribed",
      token: makeToken(email),
      source,
      createdAt: now,
      updatedAt: now,
    });
    return { status: "created" };
  },
});

export const unsubscribeByToken = mutation({
  args: { guard: v.string(), token: v.string() },
  handler: async (ctx, { guard, token }) => {
    assertGuard(guard);
    const clean = sanitizeStr(token, 80);
    const sub = await ctx.db
      .query("subscribers")
      .withIndex("by_token", (q) => q.eq("token", clean))
      .unique();
    if (!sub) return { ok: false, email: null };
    if (sub.status !== "unsubscribed") {
      await ctx.db.patch(sub._id, { status: "unsubscribed", updatedAt: Date.now() });
    }
    return { ok: true, email: sub.email };
  },
});

export const subscriberRemove = mutation({
  args: { guard: v.string(), id: v.id("subscribers") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    await ctx.db.delete(id);
  },
});

/* ========================= Campagne (bozze / programmate) ========================= */

export const campaignCreate = mutation({
  args: {
    guard: v.string(),
    title: v.string(),
    subject: v.string(),
    previewText: v.optional(v.string()),
    blocks: v.array(blockValidator),
    audience: v.string(),
    createdBy: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const now = Date.now();
    return await ctx.db.insert("campaigns", {
      title: sanitizeStr(args.title, 160),
      subject: sanitizeStr(args.subject, 200),
      previewText: args.previewText ? sanitizeStr(args.previewText, 200) : undefined,
      blocks: args.blocks,
      audience: sanitizeStr(args.audience, 60) || "all",
      status: "draft",
      totalCount: 0,
      sentCount: 0,
      failedCount: 0,
      createdBy: args.createdBy ? sanitizeStr(args.createdBy, 160) : undefined,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const campaignUpdate = mutation({
  args: {
    guard: v.string(),
    id: v.id("campaigns"),
    title: v.string(),
    subject: v.string(),
    previewText: v.optional(v.string()),
    blocks: v.array(blockValidator),
    audience: v.string(),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const campaign = await ctx.db.get(args.id);
    if (!campaign) throw new Error("Campagna non trovata.");
    if (campaign.status !== "draft" && campaign.status !== "scheduled") {
      throw new Error("La campagna è già partita: duplicala per modificarla.");
    }
    await ctx.db.patch(args.id, {
      title: sanitizeStr(args.title, 160),
      subject: sanitizeStr(args.subject, 200),
      previewText: args.previewText ? sanitizeStr(args.previewText, 200) : undefined,
      blocks: args.blocks,
      audience: sanitizeStr(args.audience, 60) || "all",
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const campaignDuplicate = mutation({
  args: { guard: v.string(), id: v.id("campaigns") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    const src = await ctx.db.get(id);
    if (!src) throw new Error("Campagna non trovata.");
    const now = Date.now();
    return await ctx.db.insert("campaigns", {
      title: `${src.title} (copia)`.slice(0, 160),
      subject: src.subject,
      previewText: src.previewText,
      blocks: src.blocks,
      audience: src.audience,
      status: "draft",
      totalCount: 0,
      sentCount: 0,
      failedCount: 0,
      createdBy: src.createdBy,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const campaignRemove = mutation({
  args: { guard: v.string(), id: v.id("campaigns") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    // elimina prima le consegne collegate
    for (let i = 0; i < 30; i++) {
      const batch = await ctx.db
        .query("campaignDeliveries")
        .withIndex("by_campaign_status", (q) => q.eq("campaignId", id))
        .take(200);
      if (batch.length === 0) break;
      for (const d of batch) await ctx.db.delete(d._id);
      if (batch.length < 200) break;
    }
    await ctx.db.delete(id);
    return null;
  },
});

export const campaignUnschedule = mutation({
  args: { guard: v.string(), id: v.id("campaigns") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    const campaign = await ctx.db.get(id);
    if (!campaign) throw new Error("Campagna non trovata.");
    if (campaign.status !== "scheduled") throw new Error("La campagna non è programmata.");
    await ctx.db.patch(id, { status: "draft", scheduledAt: undefined, updatedAt: Date.now() });
    return null;
  },
});

/** Salva e programma l'invio (il cron la preleva entro un minuto dall'orario). */
export const campaignSchedule = mutation({
  args: { guard: v.string(), id: v.id("campaigns"), scheduledAt: v.number() },
  handler: async (ctx, { guard, id, scheduledAt }) => {
    assertGuard(guard);
    const campaign = await ctx.db.get(id);
    if (!campaign) throw new Error("Campagna non trovata.");
    if (campaign.status !== "draft" && campaign.status !== "scheduled") {
      throw new Error("La campagna è già partita: duplicala per modificarla.");
    }
    if (!Number.isFinite(scheduledAt) || scheduledAt < Date.now() + 60_000) {
      throw new Error("Scegli un orario futuro (almeno un minuto da adesso).");
    }
    await ctx.db.patch(id, {
      status: "scheduled",
      scheduledAt: Math.trunc(scheduledAt),
      updatedAt: Date.now(),
    });
    return null;
  },
});

/** Invia subito: crea le consegne e avvia il primo lotto. */
export const campaignSendNow = mutation({
  args: { guard: v.string(), id: v.id("campaigns") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    await startCampaign(ctx, id);
    return null;
  },
});

/* ========================= Motore di invio ========================= */

async function recipientsFor(ctx: { db: any }, audience: string) {
  const base = await ctx.db
    .query("subscribers")
    .withIndex("by_status", (q: any) => q.eq("status", "subscribed"))
    .take(MAX_RECIPIENTS + 1);
  const filtered =
    audience === "all" ? base : base.filter((s: any) => (s.group ?? "") === audience);
  return filtered.slice(0, MAX_RECIPIENTS);
}

async function startCampaign(ctx: { db: any; scheduler: any }, campaignId: string) {
  const campaign = await ctx.db.get(campaignId);
  if (!campaign) throw new Error("Campagna non trovata.");
  if (campaign.status !== "draft" && campaign.status !== "scheduled") {
    throw new Error("La campagna è già partita.");
  }

  const recipients = await recipientsFor(ctx, campaign.audience);
  if (recipients.length === 0) {
    throw new Error("Nessun iscritto attivo per il pubblico selezionato.");
  }

  const now = Date.now();
  await ctx.db.patch(campaignId, {
    status: "sending",
    startedAt: now,
    scheduledAt: undefined,
    totalCount: recipients.length,
    sentCount: 0,
    failedCount: 0,
    lastError: undefined,
    updatedAt: now,
  });

  for (const s of recipients) {
    await ctx.db.insert("campaignDeliveries", {
      campaignId,
      subscriberId: s._id,
      email: s.email,
      name: s.name,
      token: s.token,
      status: "pending",
      createdAt: now,
    });
  }

  await ctx.scheduler.runAfter(0, anyApi.newsletter.sendBatch, { campaignId });
}

/** Cron ogni minuto: avvia le campagne il cui orario è arrivato. */
export const dispatchDue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const due = await ctx.db
      .query("campaigns")
      .withIndex("by_status_scheduled", (q: any) =>
        q.eq("status", "scheduled").lte("scheduledAt", now)
      )
      .take(5);
    for (const c of due) {
      try {
        await startCampaign(ctx, c._id);
      } catch (err) {
        await ctx.db.patch(c._id, {
          status: "draft",
          lastError: err instanceof Error ? err.message.slice(0, 280) : "Errore di avvio",
          updatedAt: Date.now(),
        });
      }
    }
    return null;
  },
});

export const getCampaignInternal = internalQuery({
  args: { id: v.id("campaigns") },
  handler: async (ctx, { id }) => await ctx.db.get(id),
});

export const takePendingDeliveries = internalQuery({
  args: { campaignId: v.id("campaigns"), limit: v.number() },
  handler: async (ctx, { campaignId, limit }) => {
    return await ctx.db
      .query("campaignDeliveries")
      .withIndex("by_campaign_status", (q: any) =>
        q.eq("campaignId", campaignId).eq("status", "pending")
      )
      .take(Math.min(Math.max(1, limit), 50));
  },
});

export const markDeliveries = internalMutation({
  args: {
    campaignId: v.id("campaigns"),
    results: v.array(
      v.object({
        id: v.id("campaignDeliveries"),
        ok: v.boolean(),
        error: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, { campaignId, results }) => {
    const campaign = await ctx.db.get(campaignId);
    if (!campaign) return null;
    let sent = 0;
    let failed = 0;
    let lastError: string | undefined;
    const now = Date.now();
    for (const r of results) {
      if (r.ok) {
        await ctx.db.patch(r.id, { status: "sent", sentAt: now });
        sent++;
      } else {
        await ctx.db.patch(r.id, {
          status: "failed",
          error: (r.error ?? "Errore sconosciuto").slice(0, 280),
        });
        failed++;
        lastError = (r.error ?? lastError ?? "Errore sconosciuto").slice(0, 280);
      }
    }
    await ctx.db.patch(campaignId, {
      sentCount: campaign.sentCount + sent,
      failedCount: campaign.failedCount + failed,
      ...(lastError ? { lastError } : {}),
      updatedAt: now,
    });
    return null;
  },
});

export const finishIfDone = internalMutation({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, { campaignId }) => {
    const campaign = await ctx.db.get(campaignId);
    if (!campaign || campaign.status !== "sending") return null;
    const pending = await ctx.db
      .query("campaignDeliveries")
      .withIndex("by_campaign_status", (q: any) =>
        q.eq("campaignId", campaignId).eq("status", "pending")
      )
      .take(1);
    if (pending.length > 0) return null;
    await ctx.db.patch(campaignId, {
      status: campaign.failedCount > 0 ? "partial" : "sent",
      sentAt: Date.now(),
      updatedAt: Date.now(),
    });
    return null;
  },
});

/** Invio a lotti: 25 email per esecuzione, poi si ripianifica da sola. */
export const sendBatch = internalAction({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, { campaignId }) => {
    const campaign = (await ctx.runQuery(anyApi.newsletter.getCampaignInternal, {
      id: campaignId,
    })) as any;
    if (!campaign || campaign.status !== "sending") return null;

    const pending = (await ctx.runQuery(anyApi.newsletter.takePendingDeliveries, {
      campaignId,
      limit: BATCH_SIZE,
    })) as any[];

    if (pending.length === 0) {
      await ctx.runMutation(anyApi.newsletter.finishIfDone, { campaignId });
      return null;
    }

    const results: Array<{ id: any; ok: boolean; error?: string }> = [];
    const chunkSize = 4;
    for (let i = 0; i < pending.length; i += chunkSize) {
      const chunk = pending.slice(i, i + chunkSize);
      const settled = await Promise.all(
        chunk.map(async (row) => {
          const unsubscribeUrl = `${siteUrl()}/newsletter/disiscrizione?token=${row.token}`;
          try {
            await sendViaProvider({
              to: row.email,
              subject: campaign.subject,
              html: renderEmail({
                subject: campaign.subject,
                previewText: campaign.previewText,
                blocks: campaign.blocks as Block[],
                unsubscribeUrl,
                recipientName: row.name,
              }),
              text: renderText({
                subject: campaign.subject,
                blocks: campaign.blocks as Block[],
                unsubscribeUrl,
              }),
              unsubscribeUrl,
            });
            return { id: row._id, ok: true };
          } catch (err) {
            return {
              id: row._id,
              ok: false,
              error: err instanceof Error ? err.message : "Errore di invio",
            };
          }
        })
      );
      results.push(...settled);
    }

    await ctx.runMutation(anyApi.newsletter.markDeliveries, { campaignId, results });

    if (pending.length === BATCH_SIZE) {
      await ctx.scheduler.runAfter(BATCH_PAUSE_MS, anyApi.newsletter.sendBatch, { campaignId });
    } else {
      await ctx.runMutation(anyApi.newsletter.finishIfDone, { campaignId });
    }
    return null;
  },
});

/* ========================= Email di prova ========================= */

export const sendTest = action({
  args: {
    guard: v.string(),
    to: v.string(),
    subject: v.string(),
    previewText: v.optional(v.string()),
    blocks: v.array(blockValidator),
  },
  handler: async (_ctx, args) => {
    assertGuard(args.guard);
    const to = sanitizeStr(args.to, 200).toLowerCase();
    if (!isEmail(to)) throw new Error("Email di prova non valida.");
    const unsubscribeUrl = `${siteUrl()}/newsletter/disiscrizione?token=prova`;
    const html = renderEmail({
      subject: sanitizeStr(args.subject, 200) || "Prova newsletter",
      previewText: args.previewText ? sanitizeStr(args.previewText, 200) : undefined,
      blocks: args.blocks,
      unsubscribeUrl,
      recipientName: "Mario",
    });
    await sendViaProvider({
      to,
      subject: `[PROVA] ${sanitizeStr(args.subject, 180) || "Newsletter"}`,
      html,
      text: renderText({
        subject: args.subject,
        blocks: args.blocks,
        unsubscribeUrl,
      }),
      unsubscribeUrl,
    });
    return true;
  },
});

/* ========================= Diagnostica provider ========================= */

/** Verifica credenziali e mittente configurati, senza inviare email. */
export const mailerCheck = action({
  args: { guard: v.string() },
  handler: async (_ctx, { guard }) => {
    assertGuard(guard);
    const mailjetKey = process.env.MAILJET_API_KEY ?? "";
    const mailjetSecret = process.env.MAILJET_API_SECRET ?? "";
    const resendKey = process.env.RESEND_API_KEY ?? "";
    const fromRaw = process.env.AW_EMAIL_FROM ?? "Andromedia Web <studio@andromediaweb.it>";
    const from = parseFrom(fromRaw);

    if (!mailjetKey || !mailjetSecret) {
      return {
        provider: resendKey ? "resend" : "none",
        from,
        ok: Boolean(resendKey),
        senders: [] as Array<{ email: string; name?: string; status?: string }>,
        note: resendKey
          ? "Mailjet non configurato: verrà usato Resend."
          : "Nessun provider configurato (MAILJET_API_KEY/MAILJET_API_SECRET mancanti).",
      };
    }

    const res = await fetch("https://api.mailjet.com/v3/REST/sender?Limit=100", {
      headers: { Authorization: `Basic ${btoa(`${mailjetKey}:${mailjetSecret}`)}` },
    });
    const raw = await res.text();
    if (!res.ok) {
      return {
        provider: "mailjet",
        from,
        ok: false,
        senders: [] as Array<{ email: string; name?: string; status?: string }>,
        note: `Credenziali rifiutate o API non raggiungibile: HTTP ${res.status} ${raw.slice(0, 200)}`,
      };
    }
    let data: any = null;
    try {
      data = JSON.parse(raw);
    } catch {
      /* ignore */
    }
    const senders = ((data?.Data ?? []) as any[]).map((s) => ({
      email: String(s.Email ?? ""),
      ...(s.Name ? { name: String(s.Name) } : {}),
      status: s.Status ? String(s.Status) : undefined,
    }));
    const match = senders.find((s) => s.email.toLowerCase() === from.email.toLowerCase());
    return {
      provider: "mailjet",
      from,
      ok: Boolean(match && (match.status ?? "").toLowerCase() === "active"),
      senders,
      note: match
        ? `Mittente ${from.email} presente (stato: ${match.status ?? "sconosciuto"}).`
        : `Mittente ${from.email} NON presente tra i sender validati Mailjet.`,
    };
  },
});
