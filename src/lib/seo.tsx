import { site, services } from "@/lib/site-data";

/**
 * Dati strutturati JSON-LD (schema.org) per i motori di ricerca e per le risposte generative.
 * Regola: ogni dato qui dichiarato deve corrispondere a ciò che l'utente vede nel sito.
 */

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

const orgId = `${site.url}/#organizzazione`;
const siteId = `${site.url}/#sito`;
const absoluteUrl = (path: string) => (path === "/" || path === "" ? site.url : `${site.url}${path}`);

/** Zona di attività dichiarata (sede in Toscana, attività in tutta Italia). */
const areaServed = [
  { "@type": "Country", name: "Italia" },
  { "@type": "AdministrativeArea", name: site.address.region },
  { "@type": "AdministrativeArea", name: "Provincia di Arezzo" },
];

/** Servizio schema.org (usato in home, servizi e nel catalogo dell'organizzazione). */
function serviceNode(s: (typeof services)[number]): Record<string, unknown> {
  return {
    "@type": "Service",
    name: s.title,
    description: s.desc,
    serviceType: s.title,
    url: `${site.url}/servizi#${s.id}`,
    areaServed,
    provider: { "@id": orgId },
  };
}

/** Attività locale: agenzia di marketing e sviluppo web con sede a Foiano della Chiana (AR). */
export function organizationGraph(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": orgId,
    name: site.name,
    legalName: site.legalName,
    url: site.url,
    slogan: site.claim,
    description: site.description,
    image: [`${site.url}/opengraph-image.png`, `${site.url}/icon.png`],
    logo: { "@type": "ImageObject", url: `${site.url}/icon.png`, width: 512, height: 512 },
    email: site.contact.email,
    telephone: "+393516728359",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: site.contact.email,
      telephone: "+393516728359",
      availableLanguage: ["Italian", "English", "Spanish", "French", "Swedish"],
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "00:00",
        closes: "23:59",
      },
    },
    vatID: `IT${site.legal.piva}`,
    taxID: site.legal.piva,
    priceRange: "€€",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.locality,
      addressRegion: site.address.province,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: site.address.geo.latitude,
      longitude: site.address.geo.longitude,
    },
    areaServed,
    knowsAbout: services.map((s) => s.title),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Servizi di marketing digitale e sviluppo web",
      itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: serviceNode(s) })),
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00",
      closes: "23:59",
    },
    sameAs: site.socials.map((s) => s.href),
  };
}

export function websiteGraph(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": siteId,
    url: site.url,
    name: site.name,
    alternateName: `${site.name} — ${site.claim}`,
    description: site.description,
    inLanguage: "it-IT",
    publisher: { "@id": orgId },
  };
}

type PageType = "WebPage" | "CollectionPage" | "ContactPage" | "AboutPage";

/** Descrizione della pagina e del suo posto nel sito (collegata a sito e organizzazione). */
export function webPageGraph(opts: {
  path: string;
  name: string;
  description: string;
  type?: PageType;
  /** Elenco di elementi principali della pagina (es. i lavori), se presente. */
  mainEntity?: Record<string, unknown>;
}): Record<string, unknown> {
  const url = absoluteUrl(opts.path);
  return {
    "@context": "https://schema.org",
    "@type": opts.type ?? "WebPage",
    "@id": `${url}#pagina`,
    url,
    name: opts.name,
    description: opts.description,
    inLanguage: "it-IT",
    isPartOf: { "@id": siteId },
    about: { "@id": orgId },
    primaryImageOfPage: { "@type": "ImageObject", url: `${site.url}/opengraph-image.png` },
    ...(opts.mainEntity ? { mainEntity: opts.mainEntity } : {}),
  };
}

export function breadcrumbGraph(items: Array<{ name: string; path: string }>): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

/** Elenco servizi (home e pagina servizi). */
export function servicesGraph(): Record<string, unknown>[] {
  return services.map((s) => ({ "@context": "https://schema.org", ...serviceNode(s) }));
}

/** FAQ: da usare SOLO dove le domande sono visibili nella pagina. */
export function faqGraph(items: Array<{ q: string; a: string }>): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/** Elenco dei lavori del portfolio (immagine, cliente, servizi svolti). */
export function worksListGraph(
  works: Array<{ title: string; client: string; url: string; category: string; description?: string; imageUrl?: string }>
): Record<string, unknown> {
  const abs = (u?: string) => (u ? (u.startsWith("http") ? u : `${site.url}${u}`) : undefined);
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Lavori di Andromedia Web",
    numberOfItems: works.length,
    itemListElement: works.map((w, i) => {
      const image = abs(w.imageUrl);
      return {
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "CreativeWork",
          name: w.title,
          genre: w.category,
          ...(w.description ? { description: w.description } : {}),
          ...(w.url ? { url: w.url } : {}),
          ...(image && !image.includes("galaxy-template") ? { image } : {}),
          creator: { "@id": orgId },
          about: w.client,
        },
      };
    }),
  };
}
