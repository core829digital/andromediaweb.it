import { buildPageMetadata } from "@/lib/site-settings";
import { JsonLd, breadcrumbGraph, webPageGraph, worksListGraph } from "@/lib/seo";
import { getPortfolioItems } from "@/lib/server-posts";
import { ScrollWorks } from "@/components/site/scroll-sections";

export async function generateMetadata() {
  return buildPageMetadata("portfolio", {
    title: "Lavori e Progetti: Siti Web ed E-commerce",
    description:
      "I progetti realizzati da Andromedia Web per aziende e brand: siti web, e-commerce, brand identity, social media, SEO e marketing digitale.",
    keywords: "portfolio agenzia web, case study e-commerce, siti web realizzati, brand identity, social media, Arezzo",
  });
}

export default async function PortfolioPage() {
  const works = await getPortfolioItems();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbGraph([
            { name: "Home", path: "/" },
            { name: "Lavori", path: "/portfolio" },
          ]),
          webPageGraph({
            path: "/portfolio",
            name: "Lavori e progetti — Andromedia Web",
            description:
              "I progetti realizzati da Andromedia Web per aziende e brand: siti web, e-commerce, brand identity, social media, SEO e marketing digitale.",
            type: "CollectionPage",
          }),
          worksListGraph(works.slice(0, 24)),
        ]}
      />

      <div className="pt-32 pb-24 md:pt-36">
        <h1 className="sr-only">Lavori — Progetti Andromedia Web</h1>
        <ScrollWorks title="Lavori" limit={24} showLink={false} items={works} />
      </div>
    </>
  );
}
