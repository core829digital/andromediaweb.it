import "server-only";
import { ConvexHttpClient } from "convex/browser";
import { cacheTag } from "next/cache";
import { portfolioSeed } from "@/lib/site-data";

export interface PostRecord {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverUrl?: string;
  tags?: string[];
  status: "draft" | "published";
  /** Data di pubblicazione esplicita; in assenza si usa createdAt. */
  publishedAt?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface WorkRecord {
  _id: string;
  title: string;
  client: string;
  url: string;
  category: string;
  description: string;
  imageUrl?: string;
  featured: boolean;
  sortOrder?: number;
  createdAt: number;
}

async function cachedQuery(name: string, args: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return null;
  try {
    const c = new ConvexHttpClient(url);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return await c.query(name as any, args);
  } catch {
    return null;
  }
}

/** Post pubblicato per slug (cached + tag "posts", invalidata dalle server actions). */
export async function getPostBySlug(slug: string): Promise<PostRecord | null> {
  "use cache";
  cacheTag(`post:${slug}`, "posts");
  const raw = (await cachedQuery("posts:getBySlug", { slug })) as PostRecord | null;
  if (!raw || raw.status !== "published") return null;
  return raw;
}

/** Tutti i post pubblicati (cached per sitemap e indice blog). */
export async function getPublishedPosts(): Promise<PostRecord[]> {
  "use cache";
  cacheTag("posts");
  const raw = (await cachedQuery("posts:listPublished", {})) as PostRecord[] | null;
  return raw ?? [];
}

/** Lavoro del portfolio pronto per il rendering lato server (pagine, sitemap e dati strutturati). */
export interface PortfolioItem {
  title: string;
  client: string;
  url: string;
  category: string;
  /** Servizi svolti, in una riga ("Sito Web, SEO, Social Media"). */
  description?: string;
  imageUrl?: string;
  createdAt?: number;
}

/** "A,\nB\nC" → "A, B, C": nel backoffice l'elenco dei servizi è scritto una voce per riga. */
function oneLine(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const parts = text
    .split(/[\n,]+/)
    .map((t) => t.trim().replace(/\.$/, ""))
    .filter(Boolean);
  return parts.length ? parts.join(", ") : undefined;
}

/**
 * Portfolio dal backoffice (Convex), ordinato come nel sito. Cached con tag "portfolio"
 * (invalidato dalle azioni del backoffice). Se Convex non risponde o è vuoto, usa il fallback statico.
 */
export async function getPortfolioItems(): Promise<PortfolioItem[]> {
  "use cache";
  cacheTag("portfolio");
  const raw = (await cachedQuery("portfolio:list", {})) as WorkRecord[] | null;
  if (raw && raw.length > 0) {
    return raw.map((w) => ({
      title: w.title,
      client: w.client,
      url: w.url,
      category: w.category,
      description: oneLine(w.description),
      imageUrl: w.imageUrl,
      createdAt: w.createdAt,
    }));
  }
  return portfolioSeed.map((w) => ({
    title: w.title,
    client: w.client,
    url: w.url,
    category: w.category,
    description: oneLine(w.description),
    imageUrl: w.imageUrl,
  }));
}
