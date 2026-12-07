import { site, services } from "@/lib/site-data";
import { buildPageMetadata, getHomeContent } from "@/lib/site-settings";
import { JsonLd, webPageGraph } from "@/lib/seo";
import { Hero } from "@/components/site/hero";
import { ScrollServices, ScrollWorks } from "@/components/site/scroll-sections";
import { SpaceCta } from "@/components/site/space-cta";
import { getPortfolioItems } from "@/lib/server-posts";

export async function generateMetadata() {
  return buildPageMetadata("home", {
    title: "Andromedia Web | Agenzia di Marketing e Siti Web ad Arezzo",
    absoluteTitle: true,
    description: "Agenzia di marketing e sviluppo web a Foiano della Chiana (Arezzo): siti web, e-commerce, SEO, social media, advertising, brand identity e AI.",
    keywords:
      "agenzia marketing Arezzo, agenzia web Arezzo, sviluppo siti web, e-commerce, SEO, social media, advertising, brand identity, intelligenza artificiale, Foiano della Chiana",
  });
}

export default async function HomePage() {
  const [content, works] = await Promise.all([getHomeContent(), getPortfolioItems()]);

  return (
    <>
      <Hero content={content.hero} />

      <JsonLd
        data={[
          webPageGraph({
            path: "/",
            name: "Andromedia Web — Agenzia di marketing e siti web ad Arezzo",
            description: site.description,
          }),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Servizi Andromedia Web",
            itemListElement: services.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Service",
                name: s.title,
                description: s.desc,
                url: `${site.url}/servizi#${s.id}`,
                provider: { "@id": `${site.url}/#organizzazione` },
              },
            })),
          },
        ]}
      />

      {/* Servizi — scroll animation orizzontale */}
      <section id="servizi" className="scroll-mt-24 pt-10 md:pt-16">
        <ScrollServices title={content.servizi.title} />
      </section>

      {/* Lavori — card impilate con scroll animation */}
      <section id="lavori" className="scroll-mt-24 pt-24 md:pt-32">
        <ScrollWorks title={content.lavori.title} limit={6} items={works} />
      </section>

      {/* CTA finale */}
      <SpaceCta />
    </>
  );
}
