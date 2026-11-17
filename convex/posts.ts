import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { assertGuard, isSlug, sanitizeStr } from "./lib";

export const generateUploadUrl = mutation({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    return await ctx.storage.generateUploadUrl();
  },
});

type PostDoc = {
  publishedAt?: number;
  sortOrder?: number;
  createdAt: number;
};

/** Ordine condiviso: se almeno un post ha un ordine manuale vince quello
 *  (i post senza sortOrder vanno in fondo); altrimenti si segue la data di
 *  pubblicazione (fallback: data di creazione), la più recente prima. */
function sortPosts(posts: PostDoc[]): PostDoc[] {
  if (posts.some((p) => p.sortOrder != null)) {
    return posts.sort(
      (a, b) =>
        (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) ||
        (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt)
    );
  }
  return posts.sort(
    (a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt)
  );
}

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db
      .query("posts")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    return sortPosts(all);
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    return sortPosts(await ctx.db.query("posts").collect());
  },
});

/** Salvataggio dell'ordine manuale: l'array contiene gli id nel nuovo ordine. */
export const reorder = mutation({
  args: { guard: v.string(), ids: v.array(v.id("posts")) },
  handler: async (ctx, { guard, ids }) => {
    assertGuard(guard);
    for (let i = 0; i < ids.length; i++) {
      await ctx.db.patch(ids[i], { sortOrder: i });
    }
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    return await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
  },
});

function postArgs(args: {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags?: string[];
  status: "draft" | "published";
}) {
  const title = sanitizeStr(args.title, 140);
  const slug = sanitizeStr(args.slug, 120).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (!title) throw new Error("Il titolo è obbligatorio.");
  if (!isSlug(slug)) throw new Error("Slug non valido (solo lettere minuscole, numeri e trattini).");
  return {
    title,
    slug,
    excerpt: sanitizeStr(args.excerpt, 300),
    content: sanitizeStr(args.content, 40_000),
    tags: (args.tags ?? []).slice(0, 10).map((t) => sanitizeStr(t, 40)),
    status: args.status,
  };
}

export const create = mutation({
  args: {
    guard: v.string(),
    title: v.string(),
    slug: v.string(),
    excerpt: v.string(),
    content: v.string(),
    coverStorageId: v.optional(v.id("_storage")),
    tags: v.optional(v.array(v.string())),
    status: v.union(v.literal("draft"), v.literal("published")),
    publishedAt: v.optional(v.number()),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const data = postArgs(args);
    const existing = await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", data.slug))
      .unique();
    if (existing) throw new Error("Slug già esistente");
    const now = Date.now();
    let coverUrl: string | undefined = undefined;
    if (args.coverStorageId) {
      coverUrl = (await ctx.storage.getUrl(args.coverStorageId)) ?? undefined;
    }
    const publishedAt = args.publishedAt ?? (args.status === "published" ? now : undefined);
    // Se è attivo l'ordine manuale, il nuovo post entra in cima all'elenco.
    let sortOrder: number | undefined = args.sortOrder;
    if (sortOrder === undefined) {
      const all = await ctx.db.query("posts").collect();
      const manual = all.map((p) => p.sortOrder).filter((s): s is number => s != null);
      if (manual.length > 0) sortOrder = Math.min(...manual) - 1;
    }
    return await ctx.db.insert("posts", {
      ...data,
      coverStorageId: args.coverStorageId,
      coverUrl,
      ...(publishedAt !== undefined ? { publishedAt } : {}),
      ...(sortOrder !== undefined ? { sortOrder } : {}),
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    guard: v.string(),
    id: v.id("posts"),
    title: v.string(),
    slug: v.string(),
    excerpt: v.string(),
    content: v.string(),
    coverStorageId: v.optional(v.id("_storage")),
    tags: v.optional(v.array(v.string())),
    status: v.union(v.literal("draft"), v.literal("published")),
    /** numero = imposta, null = cancella, assente = mantieni quella attuale. */
    publishedAt: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const data = postArgs(args);
    let coverUrl: string | undefined = undefined;
    if (args.coverStorageId) {
      coverUrl = (await ctx.storage.getUrl(args.coverStorageId)) ?? undefined;
    }
    return await ctx.db.patch(args.id, {
      ...data,
      coverStorageId: args.coverStorageId,
      ...(coverUrl ? { coverUrl } : {}),
      ...(args.publishedAt !== undefined ? { publishedAt: args.publishedAt ?? undefined } : {}),
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { guard: v.string(), id: v.id("posts") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    await ctx.db.delete(id);
  },
});

export const setStatus = mutation({
  args: {
    guard: v.string(),
    id: v.id("posts"),
    status: v.union(v.literal("draft"), v.literal("published")),
  },
  handler: async (ctx, { guard, id, status }) => {
    assertGuard(guard);
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
  },
});
