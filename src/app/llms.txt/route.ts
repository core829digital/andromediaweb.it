import { services, faq, site } from "@/lib/site-data";
import { getPortfolioItems, getPublishedPosts } from "@/lib/server-posts";

/**
 * /llms.txt — riassunto del sito in Markdown per i motori di risposta e gli assistenti AI
 * (ChatGPT, Gemini, Perplexity, Claude…): chi siamo, cosa facciamo, dove siamo, pagine principali.
 * Generato dai dati del sito, quindi sempre allineato a servizi, lavori e articoli pubblicati.
 */
export async function GET(): Promise<Response> {
  const [works, posts] = await Promise.all([getPortfolioItems().catch(() => []), getPublishedPosts().catch(() => [])]);

  const lines: string[] = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} (${site.legalName}, P.IVA ${site.legal.piva}) è un'agenzia di marketing e sviluppo web con sede a ${site.address.locality} (${site.address.province}), ${site.address.region}, Italia. Operativi 24/7. Claim: "${site.claim}".`,
    "",
    "## Servizi",
    ...services.map((s) => `- [${s.title}](${site.url}/servizi#${s.id}): ${s.desc}`),
    "",
    "## Pagine principali",
    `- [Home](${site.url}/): panoramica dell'agenzia`,
    `- [Servizi](${site.url}/servizi): tutti i servizi e le domande frequenti`,
    `- [Lavori](${site.url}/portfolio): progetti realizzati per aziende e brand`,
    `- [Blog](${site.url}/blog): articoli e approfondimenti su marketing digitale, SEO e sviluppo web`,
    `- [Contatti](${site.url}/contatti): richiesta di contatto e consulenza`,
    "",
    "## Contatti",
    `- Sede: ${site.legal.legalAddress}`,
    `- Email: ${site.contact.email}`,
    `- Telefono: ${site.contact.phone}`,
    `- Sito: ${site.url}`,
    "",
    "## Domande frequenti",
    ...faq.map((f) => `- **${f.q}** ${f.a}`),
  ];

  if (works.length) {
    lines.push(
      "",
      "## Lavori selezionati",
      ...works.slice(0, 12).map((w) => `- ${w.title} (${w.category})${w.description ? `: ${w.description}` : ""}${w.url ? ` — ${w.url}` : ""}`)
    );
  }
  if (posts.length) {
    lines.push("", "## Articoli recenti", ...posts.slice(0, 10).map((p) => `- [${p.title}](${site.url}/blog/${p.slug})${p.excerpt ? `: ${p.excerpt}` : ""}`));
  }

  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
