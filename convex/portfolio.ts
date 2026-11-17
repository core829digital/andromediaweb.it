import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { assertGuard, isHttpUrl, sanitizeStr } from "./lib";

const CATEGORIES = [
  "Sito Web",
  "E-Commerce",
  "Brand Identity",
  "Social Media",
  "Advertising",
  "SEO",
  "Intelligenza Artificiale",
] as const;

export const list = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db
      .query("portfolio")
      .withIndex("by_created")
      .order("desc")
      .collect();
    // Ordinamento manuale (sortOrder crescente); chi non ha sortOrder segue
    // l'ordine cronologico inverso, quindi nessun salto alla prima installazione.
    return all.sort(
      (a, b) => (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) || b.createdAt - a.createdAt
    );
  },
});

export const generateUploadUrl = mutation({
  args: { guard: v.string() },
  handler: async (ctx, { guard }) => {
    assertGuard(guard);
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    guard: v.string(),
    title: v.string(),
    client: v.string(),
    url: v.string(),
    category: v.string(),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    featured: v.boolean(),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const title = sanitizeStr(args.title, 120);
    const client = sanitizeStr(args.client, 120);
    if (!title || !client) throw new Error("Titolo e cliente sono obbligatori.");
    const url = sanitizeStr(args.url, 400);
    if (url && !isHttpUrl(url)) throw new Error("URL progetto non valido.");
    const category = (CATEGORIES as readonly string[]).includes(args.category)
      ? args.category
      : "Sito Web";
    let imageUrl: string | undefined = undefined;
    if (args.imageStorageId) {
      imageUrl = (await ctx.storage.getUrl(args.imageStorageId)) ?? undefined;
    }
    return await ctx.db.insert("portfolio", {
      title,
      client,
      url,
      category,
      description: sanitizeStr(args.description, 800),
      imageStorageId: args.imageStorageId,
      imageUrl,
      featured: args.featured === true,
      ...(args.sortOrder !== undefined ? { sortOrder: args.sortOrder } : {}),
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    guard: v.string(),
    id: v.id("portfolio"),
    title: v.string(),
    client: v.string(),
    url: v.string(),
    category: v.string(),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    featured: v.boolean(),
  },
  handler: async (ctx, args) => {
    assertGuard(args.guard);
    const title = sanitizeStr(args.title, 120);
    const client = sanitizeStr(args.client, 120);
    if (!title || !client) throw new Error("Titolo e cliente sono obbligatori.");
    const url = sanitizeStr(args.url, 400);
    if (url && !isHttpUrl(url)) throw new Error("URL progetto non valido.");
    const category = (CATEGORIES as readonly string[]).includes(args.category)
      ? args.category
      : "Sito Web";
    // Senza nuova immagine conserva quella esistente (storageId e URL).
    if (args.imageStorageId) {
      const imageUrl = (await ctx.storage.getUrl(args.imageStorageId)) ?? undefined;
      await ctx.db.patch(args.id, {
        title,
        client,
        url,
        category,
        description: sanitizeStr(args.description, 800),
        featured: args.featured === true,
        imageStorageId: args.imageStorageId,
        imageUrl,
      });
    } else {
      await ctx.db.patch(args.id, {
        title,
        client,
        url,
        category,
        description: sanitizeStr(args.description, 800),
        featured: args.featured === true,
      });
    }
  },
});

/** Salvataggio dell'ordine manuale: l'array contiene gli id nel nuovo ordine. */
export const reorder = mutation({
  args: { guard: v.string(), ids: v.array(v.id("portfolio")) },
  handler: async (ctx, { guard, ids }) => {
    assertGuard(guard);
    for (let i = 0; i < ids.length; i++) {
      await ctx.db.patch(ids[i], { sortOrder: i });
    }
  },
});

export const remove = mutation({
  args: { guard: v.string(), id: v.id("portfolio") },
  handler: async (ctx, { guard, id }) => {
    assertGuard(guard);
    await ctx.db.delete(id);
  },
});
