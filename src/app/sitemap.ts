import type { MetadataRoute } from "next";
import { site } from "@/lib/site-data";
import { getPortfolioItems, getPublishedPosts } from "@/lib/server-posts";

/** "05/12/2026" → Date (data di ultima modifica delle pagine legali). */
function parseItDate(value: string): Date | undefined {
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return undefined;
  const d = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
  return Number.isNaN(d.getTime()) ? undefined : d;
}

const latest = (dates: Array<number | undefined>): Date | undefined => {
  const valid = dates.filter((d): d is number => typeof d === "number" && Number.isFinite(d));
  return valid.length ? new Date(Math.max(...valid)) : undefined;
};

/** Solo URL assoluti https (Convex storage): i percorsi relativi del fallback statico vengono resi assoluti. */
const absolute = (u: string | undefined): string | undefined =>
  u ? (u.startsWith("http") ? u : `${site.url}${u.startsWith("/") ? "" : "/"}${u}`) : undefined;

/**
 * Sitemap: SOLO indirizzi sul dominio ufficiale, date di modifica VERE (ricavate dai contenuti: se una
 * pagina non ha una data affidabile, la data viene omessa invece di dichiarare "modificata adesso"),
 * e immagini di portfolio e articoli per l'indicizzazione su Google Immagini.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [works, posts] = await Promise.all([
    getPortfolioItems().catch(() => []),
    getPublishedPosts().catch(() => []),
  ]);

  const worksDate = latest(works.map((w) => w.createdAt));
  const postsDate = latest(posts.map((p) => p.updatedAt ?? p.createdAt));
  const legalDate = parseItDate(site.legal.lastUpdate);
  const workImages = works.map((w) => absolute(w.imageUrl)).filter((u): u is string => Boolean(u) && !u!.includes("galaxy-template"));

  const entry = (
    path: string,
    changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>,
    priority: number,
    lastModified?: Date,
    images?: string[]
  ): MetadataRoute.Sitemap[number] => ({
    url: path === "/" ? site.url : `${site.url}${path}`,
    changeFrequency,
    priority,
    ...(lastModified ? { lastModified } : {}),
    ...(images && images.length ? { images } : {}),
  });

  const statics: MetadataRoute.Sitemap = [
    entry("/", "weekly", 1, latest([worksDate?.getTime(), postsDate?.getTime()]), workImages.slice(0, 6)),
    entry("/servizi", "monthly", 0.9),
    entry("/portfolio", "weekly", 0.8, worksDate, workImages),
    entry("/blog", "weekly", 0.7, postsDate),
    entry("/contatti", "yearly", 0.7),
    entry("/privacy-policy", "yearly", 0.3, legalDate),
    entry("/cookie", "yearly", 0.3, legalDate),
    entry("/termini", "yearly", 0.3, legalDate),
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((p) =>
    entry(`/blog/${p.slug}`, "monthly", 0.6, new Date(p.updatedAt ?? p.createdAt), absolute(p.coverUrl) ? [absolute(p.coverUrl)!] : undefined)
  );

  return [...statics, ...postEntries];
}
