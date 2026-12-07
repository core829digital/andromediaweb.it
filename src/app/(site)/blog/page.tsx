import { Section, Container } from "@/components/section";
import { Reveal } from "@/components/reveal";
import { BlogEditorial } from "@/components/site/blog-editorial";
import { getPublishedPosts } from "@/lib/server-posts";
import { JsonLd, breadcrumbGraph } from "@/lib/seo";
import { buildPageMetadata } from "@/lib/site-settings";
import { site } from "@/lib/site-data";

export async function generateMetadata() {
  const meta = await buildPageMetadata("blog", {
    title: "Blog di Marketing Digitale, SEO e Web",
    description:
      "Articoli, case study e approfondimenti su marketing digitale, SEO, social media, e-commerce e sviluppo web dal team di Andromedia Web.",
  });
  // feed RSS dichiarato nell'<head>: lettori e motori scoprono i nuovi articoli
  return { ...meta, alternates: { ...meta.alternates, types: { "application/rss+xml": "/blog/feed.xml" } } };
}

export default async function BlogPage() {
  const posts = await getPublishedPosts();
  return (
    <>
      <Section className="relative overflow-hidden pt-40 pb-14">
        <Container>
          <Reveal eager>
            <h1 className="font-heading text-[2.704rem] leading-[1.02] md:text-[4.32rem]">
              Il <span>journal</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
              Storie di brand, tecnologia e marketing digitale: idee, progetti e
              appunti di lavoro dal nostro studio.
            </p>
          </Reveal>
        </Container>
      </Section>

      <Section>
        <Container className="pb-28">
          <h2 className="sr-only">Tutti gli articoli</h2>
          <JsonLd
            data={[
              {
                "@context": "https://schema.org",
                "@type": "Blog",
                "@id": `${site.url}/blog#blog`,
                name: `Blog — ${site.name}`,
                url: `${site.url}/blog`,
                inLanguage: "it-IT",
                publisher: { "@id": `${site.url}/#organizzazione` },
              },
              breadcrumbGraph([
                { name: "Home", path: "/" },
                { name: "Blog", path: "/blog" },
              ]),
            ]}
          />
          <BlogEditorial posts={posts} />
        </Container>
      </Section>
    </>
  );
}
