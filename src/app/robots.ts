import type { MetadataRoute } from "next";
import { site } from "@/lib/site-data";

/**
 * robots.txt: tutto il sito è indicizzabile tranne area riservata, API e pagine con token personali.
 * I crawler dei motori di ricerca E dei motori di risposta AI (Googlebot, Bingbot, GPTBot, ClaudeBot,
 * PerplexityBot, Google-Extended…) sono ammessi: la visibilità nelle risposte generative è un obiettivo.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/newsletter/"],
      },
      {
        // scraper massivi senza valore per la ricerca
        userAgent: ["CCBot", "Bytespider"],
        disallow: "/",
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
