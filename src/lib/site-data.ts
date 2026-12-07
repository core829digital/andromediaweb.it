/** Dominio di produzione: l'unico indirizzo che deve comparire in canonical, sitemap, Open Graph e dati strutturati. */
export const PRODUCTION_URL = "https://www.andromediaweb.it";

/**
 * URL canonico del sito. Si può cambiare con NEXT_PUBLIC_SITE_URL (es. per un nuovo dominio),
 * MA un valore vuoto, non valido o che punta a un indirizzo di anteprima `*.vercel.app` viene ignorato:
 * se NEXT_PUBLIC_SITE_URL su Vercel resta sull'indirizzo tecnico, i motori di ricerca non devono mai
 * vederlo come "sito ufficiale".
 */
function resolveSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (!raw) return PRODUCTION_URL;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.hostname.endsWith(".vercel.app") || u.hostname === "localhost") return PRODUCTION_URL;
    return u.origin;
  } catch {
    return PRODUCTION_URL;
  }
}

export const site = {
  name: "Andromedia Web",
  legalName: "Andromeda di Toni Serban",
  /** URL canonico (dominio attivo, servito su www). Vedi resolveSiteUrl(). */
  url: resolveSiteUrl(),
  claim: "The future is now",
  description:
    "Agenzia di marketing e sviluppo web a Foiano della Chiana (Arezzo): Brand Identity, SEO, Social Media, Advertising, Intelligenza Artificiale, Siti Web ed E-Commerce.",
  contact: {
    email: "info@andromediaweb.it",
    support: "support@andromediaweb.it",
    phone: "(+39) 351 672 8359",
    phoneHref: "tel:+393516728359",
    city: "Foiano della Chiana (AR)",
    hours: "24/7",
    calendly: "https://calendly.com/toni-andromediaweb/30min",
  },
  legal: {
    piva: "02449760517",
    holder: "Andromeda di Toni Serban",
    legalAddress: "P.zza G. Ambrosoli, 9 — Foiano della Chiana, 52045 (AR)",
    lastUpdate: "05/12/2026",
  },
  /** Indirizzo strutturato (stesso della sede legale): alimenta i dati strutturati e la SEO locale. */
  address: {
    street: "Piazza G. Ambrosoli, 9",
    locality: "Foiano della Chiana",
    province: "AR",
    region: "Toscana",
    postalCode: "52045",
    country: "IT",
    /** Coordinate del centro di Foiano della Chiana (approssimate al paese). */
    geo: { latitude: 43.25, longitude: 11.82 },
  },
  socials: [
    { name: "Facebook", href: "https://www.facebook.com/andromediaweb.it/", icon: "facebook" },
    { name: "X", href: "https://x.com/andromediaweb_/", icon: "x-social" },
    { name: "Instagram", href: "https://www.instagram.com/andromediaweb_/", icon: "instagram" },
    { name: "LinkedIn", href: "https://www.linkedin.com/company/andromedia-web/", icon: "linkedin" },
  ],
} as const;

export const services = [
  {
    id: "brand-identity",
    icon: "brand",
    index: "01",
    title: "Brand Identity",
    short: "Brand\nIdentity",
    desc: "Creiamo una Brand Identity che rispecchi la tua visione e i tuoi valori, rendendo la tua azienda unica e riconoscibile.",
  },
  {
    id: "seo",
    icon: "seo",
    index: "02",
    title: "Ottimizzazione SEO",
    short: "Ottimizzazione\nSEO",
    desc: "Ottimizzare la SEO significa migliorare la visibilità del tuo sito sui motori di ricerca, aumentando la possibilità di raggiungere il tuo pubblico target e ottenere più traffico organico.",
  },
  {
    id: "social",
    icon: "social",
    index: "03",
    title: "Social Media Marketing",
    short: "Social Media\nMarketing",
    desc: "Il Social Media Marketing ti consente di connetterti con il tuo pubblico, costruire una community attiva e rafforzare la visibilità del tuo brand con contenuti mirati.",
  },
  {
    id: "advertising",
    icon: "ads",
    index: "04",
    title: "Sponsorizzazioni Advertising",
    short: "Sponsorizzazioni\nAdvertising",
    desc: "L'advertising su Google e nei Social Network ti aiuta a raggiungere nuovo pubblico, aumentare la visibilità del tuo brand e ottenere risultati concreti con campagne mirate.",
  },
  {
    id: "ai",
    icon: "ai",
    index: "05",
    title: "Intelligenza Artificiale",
    short: "Intelligenza\nArtificiale",
    desc: "L'intelligenza artificiale rivoluziona il digitale, ottimizzando processi e risultati; anche questo sito web è stato realizzato grazie al suo supporto.",
  },
  {
    id: "web",
    icon: "web",
    index: "06",
    title: "Sviluppo Siti Web",
    short: "Sviluppo\nSiti Web",
    desc: "Sviluppiamo siti web ed E-Commerce su misura, combinando design accattivante e funzionalità avanzate per valorizzare il tuo brand online.",
  },
] as const;

export const processSteps = [
  {
    id: "scoperta",
    index: "01",
    title: "Scoperta",
    desc: "Tutto nasce da un confronto umano.",
  },
  {
    id: "strategia",
    index: "02",
    title: "Strategia",
    desc: "Studio e messa in atto della miglior strategia di azione.",
  },
  {
    id: "sviluppo",
    index: "03",
    title: "Sviluppo",
    desc: "È ora di mettere all'opera quanto progettato.",
  },
  {
    id: "lancio",
    index: "04",
    title: "Lancio",
    desc: "Pubblicazione dell'opera che ritorna agli esseri umani.",
  },
] as const;

export const keyPoints = [
  { icon: "compass", title: "Esperienza", desc: "Trasformiamo l'esperienza in soluzioni concrete per il presente." },
  { icon: "direction", title: "Direzione", desc: "La direzione è chiara, ma il viaggio lo intraprendiamo insieme, passo dopo passo." },
  { icon: "organize", title: "Organizzazione", desc: "Prepariamo i migliori strumenti per affrontare ogni tappa con successo." },
  { icon: "team", title: "Team", desc: "Grazie a un team coeso, giovane e altamente energico, trasformiamo idee in realtà." },
  { icon: "evolve", title: "Evoluzione", desc: "Il mondo cambia rapidamente, noi evolviamo insieme per offrire la miglior esperienza." },
  { icon: "heart", title: "Umano", desc: "Dietro tutto ciò ci sono esseri umani, che creano per altri esseri umani." },
] as const;

export const faq = [
  {
    q: "Perché il valore del Brand è così importante?",
    a: "Il valore del Brand è cruciale perché rafforza la fiducia dei clienti, aumenta la riconoscibilità e distingue la tua azienda dalla concorrenza.",
  },
  {
    q: "Come integrate l'intelligenza artificiale?",
    a: "Integriamo l'intelligenza artificiale, il futuro della tecnologia, per creare servizi più rapidi, efficienti e personalizzati.",
  },
  {
    q: "Quanto costa fare un sito web?",
    a: "Il costo è direttamente proporzionale al lavoro, alla tecnologia e alle funzioni di cui avrai bisogno per realizzare il sito web conforme con le esigenze della tua attività. Contattaci per valutare insieme le tue idee.",
  },
  {
    q: "Come funziona un'attività nei Social Network?",
    a: "I social network sono uno dei nostri settori preferiti: valorizziamo il rapporto umano e l'identità aziendale, comunicando al meglio gli ideali del tuo brand con strategie innovative. Ogni sfida per noi è pura motivazione!",
  },
  {
    q: "Che tipo di assistenza offrite?",
    a: "Offriamo assistenza 24/7 perché dedizione e lavoro sono parte della nostra vita. Ci impegniamo a garantirti il miglior servizio possibile. Per consigli su come migliorare il nostro servizio puoi inviarci il tuo feedback a support@andromediaweb.it o attraverso il nostro modulo di contatto: siamo al servizio dell'umanità.",
  },
] as const;

/** Fallback statico (una volta collegato Convex, il portfolio vive nel backoffice). */
export const portfolioSeed = [
  {
    title: "Dottor Canapa",
    client: "Dottor Canapa",
    url: "https://dottorcanapa.com/",
    category: "E-Commerce",
    imageUrl: "/works/galaxy-template.jpg",
    description:
      "Consulenza Marketing Dedicata, E-Commerce, Social Media, Intelligenza Artificiale, SEO, Grafiche e Stampe, Set Fotografico Prodotti.",
  },
  {
    title: "Sara Calligrafia",
    client: "Sara Calligrafia",
    url: "https://saracalligrafia.com/",
    category: "Sito Web",
    imageUrl: "/works/galaxy-template.jpg",
    description: "Sviluppo Sito Web, Adattamento Logo, Mail Professionale, SEO.",
  },
  {
    title: "The Office Agency",
    client: "The Office Agency",
    url: "https://theofficeagency.it/",
    category: "Sito Web",
    imageUrl: "/works/galaxy-template.jpg",
    description: "Sviluppo Sito Web, Intelligenza Artificiale, Consulenza Marchio, SEO, Email Professionale.",
  },
  {
    title: "QuartoAtto",
    client: "QuartoAtto",
    url: "https://quartoatto.com/",
    category: "E-Commerce",
    imageUrl: "/works/galaxy-template.jpg",
    description: "Consulenza Marketing Dedicata, E-Commerce, Intelligenza Artificiale, Grafiche, Mail Professionale.",
  },
  {
    title: "C'era Una Volta",
    client: "Gelateria C'era Una Volta",
    url: "https://gelateriaceraunavolta.com/",
    category: "Sito Web",
    imageUrl: "/works/galaxy-template.jpg",
    description: "Sviluppo Sito Web, Social Media, Grafiche e Stampe.",
  },
  {
    title: "Winex",
    client: "Winex",
    url: "https://winex.ro/",
    category: "Sito Web",
    imageUrl: "/works/galaxy-template.jpg",
    description: "Consulenza Marketing Dedicata, Sviluppo Sito Web, Intelligenza Artificiale, Grafiche e Stampe, Social Media.",
  },
] as const;

/** Loghi dei partner per il marquee — bianchi su trasparente: neri in light mode, bianchi in dark. */
export const clientLogos = [
  { name: "Dottor Canapa", src: "/branding/partners/dottor-canapa.png" },
  { name: "Dog&Cat Market", src: "/branding/partners/dog-and-cat-market.png" },
  { name: "QuartoAtto", src: "/branding/partners/quartoatto.png" },
  { name: "Sara Calligrafia", src: "/branding/partners/sara-calligrafia.png" },
  { name: "C'era Una Volta", src: "/branding/partners/cera-una-volta.png" },
  { name: "Winex Infissi", src: "/branding/partners/winex-infissi.png" },
  { name: "The Office Agency", src: "/branding/partners/the-office-agency.png" },
  { name: "Porsenna Resort", src: "/branding/partners/porsenna-resort.png" },
  { name: "Agricola Foianese", src: "/branding/partners/agricola-foianese.png" },
  { name: "Erboristeria L'Alveare", src: "/branding/partners/erboristeria-alveare.png" },
  { name: "Residenza Cà dei Frati", src: "/branding/partners/residenza-ca-dei-frati.png" },
  { name: "Villa Pandolfini Bozzo", src: "/branding/partners/villa-pandolfini-bozzo.png" },
  { name: "Role Are Nov", src: "/branding/partners/role-are-nov.png" },
] as const;

export const navLinks = [
  { href: "/", label: "Home", index: "01" },
  { href: "/servizi", label: "Servizi", index: "02" },
  { href: "/portfolio", label: "Lavori", index: "03" },
  { href: "/blog", label: "Blog", index: "04" },
  { href: "/contatti", label: "Contatti", index: "05" },
] as const;
