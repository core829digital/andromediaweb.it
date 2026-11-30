import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  posts: defineTable({
    title: v.string(),
    slug: v.string(),
    excerpt: v.string(),
    content: v.string(),
    coverStorageId: v.optional(v.id("_storage")),
    coverUrl: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    status: v.union(v.literal("draft"), v.literal("published")),
    /** Data di pubblicazione scelta dall'amministratore (ms). Se assente si usa createdAt. */
    publishedAt: v.optional(v.number()),
    /** Ordinamento manuale: minore = più in alto nel blog. */
    sortOrder: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]).index("by_status", ["status"]),

  portfolio: defineTable({
    title: v.string(),
    client: v.string(),
    url: v.string(),
    category: v.string(),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    imageUrl: v.optional(v.string()),
    featured: v.boolean(),
    /** Ordinamento manuale: minore = più in alto nel portfolio. */
    sortOrder: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_created", ["createdAt"]),

  /**
   * Sondaggi "Analisi preliminare del tuo e-commerce" (ecommerce.andromediaweb.it).
   * Arrivano dal server della landing con guardia; compaiono in /admin → Analisi e-commerce.
   */
  leads: defineTable({
    site: v.string(),
    revenue: v.string(),
    difficulty: v.string(),
    goal: v.string(),
    phone: v.string(),
    email: v.string(),
    source: v.string(),
    /** new = notifica non letta · read = vista nel backoffice · contacted = cliente ricontattato */
    status: v.union(v.literal("new"), v.literal("read"), v.literal("contacted")),
    /** Esito dell'email di notifica al team. */
    emailStatus: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
    emailError: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_created", ["createdAt"])
    .index("by_status", ["status"]),

  messages: defineTable({
    name: v.string(),
    email: v.string(),
    message: v.string(),
    source: v.string(),
    createdAt: v.number(),
  }).index("by_created", ["createdAt"]),

  /** Impostazioni e contenuti del sito (chiave → valore JSON flessibile). */
  settings: defineTable({
    key: v.string(),
    value: v.any(),
    updatedAt: v.number(),
    updatedBy: v.optional(v.string()),
  }).index("by_key", ["key"]),

  /** Eventi analytics: view/click tracciati via endpoint firmato. */
  events: defineTable({
    type: v.union(v.literal("view"), v.literal("click")),
    path: v.string(),
    label: v.optional(v.string()),
    ref: v.optional(v.string()),
    ip: v.optional(v.string()),
    ts: v.number(),
  })
    .index("by_ts", ["ts"])
    .index("by_type_ts", ["type", "ts"])
    .index("by_path_ts", ["path", "ts"])
    .index("by_ip_ts", ["ip", "ts"]),

  /** Registro audit: ogni azione amministrativa è tracciata. */
  auditLog: defineTable({
    actor: v.string(),
    action: v.string(),
    target: v.string(),
    detail: v.optional(v.string()),
    ts: v.number(),
  }).index("by_ts", ["ts"]),

  /** Iscritti alla newsletter (il token alimenta il link di disiscrizione). */
  subscribers: defineTable({
    email: v.string(),
    name: v.optional(v.string()),
    /** Gruppo di appartenenza (es. "Clienti", "Prospect"); assente = Generale. */
    group: v.optional(v.string()),
    status: v.union(v.literal("subscribed"), v.literal("unsubscribed")),
    token: v.string(),
    source: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_status", ["status"])
    .index("by_token", ["token"])
    .index("by_created", ["createdAt"]),

  /** Campagne newsletter: bozza → programmata → in invio → inviata (o parziale). */
  campaigns: defineTable({
    title: v.string(),
    subject: v.string(),
    previewText: v.optional(v.string()),
    blocks: v.array(
      v.object({
        type: v.string(),
        text: v.optional(v.string()),
        url: v.optional(v.string()),
        alt: v.optional(v.string()),
        caption: v.optional(v.string()),
        color: v.optional(v.string()),
        size: v.optional(v.number()),
      })
    ),
    /** "all" oppure il nome del gruppo. */
    audience: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("scheduled"),
      v.literal("sending"),
      v.literal("sent"),
      v.literal("partial")
    ),
    scheduledAt: v.optional(v.number()),
    startedAt: v.optional(v.number()),
    sentAt: v.optional(v.number()),
    totalCount: v.number(),
    sentCount: v.number(),
    failedCount: v.number(),
    lastError: v.optional(v.string()),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_created", ["createdAt"])
    .index("by_status_scheduled", ["status", "scheduledAt"]),

  /** Conseguenze per destinatario: coda persistente e tracciamento dell'invio. */
  campaignDeliveries: defineTable({
    campaignId: v.id("campaigns"),
    subscriberId: v.id("subscribers"),
    email: v.string(),
    name: v.optional(v.string()),
    token: v.string(),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_campaign_status", ["campaignId", "status"])
    .index("by_campaign_email", ["campaignId", "email"]),
});
