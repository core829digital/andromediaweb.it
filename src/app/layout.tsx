import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site-data";
import { SmoothScroll } from "@/components/smooth-scroll";

// Saans (Displaay) è un font commerciale: il sito usa "Saans" se installato
// localmente, altrimenti il fallback libero Inter (look neutro e friendly,
// vicino al mood di ChatGPT).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — The Future is Now`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: [
    "agenzia marketing Arezzo",
    "agenzia web Arezzo",
    "sviluppo siti web",
    "e-commerce",
    "brand identity",
    "SEO",
    "social media marketing",
    "advertising",
    "intelligenza artificiale",
    "Foiano della Chiana",
    "Toscana",
  ],
  category: "Agenzia di marketing digitale",
  creator: site.legalName,
  publisher: site.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "it_IT",
    siteName: site.name,
    url: site.url,
    title: `${site.name} — The Future is Now`,
    description: site.description,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, type: "image/png", alt: site.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — The Future is Now`,
    description: site.description,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: site.name }],
    site: "@andromediaweb_",
  },
  appleWebApp: {
    capable: true,
    title: site.name,
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false, address: false, email: false },
  // Google Search Console: codice del meta tag di verifica (NEXT_PUBLIC_GSC_VERIFICATION), se impostato.
  // Bing Webmaster Tools: codice del meta tag (NEXT_PUBLIC_BING_VERIFICATION), se impostato.
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION || process.env.NEXT_PUBLIC_BING_VERIFICATION
    ? {
        verification: {
          ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION.trim() } : {}),
          ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
            ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION.trim() } }
            : {}),
        },
      }
    : {}),
  authors: [{ name: site.legalName, url: site.url }],
  other: {
    "msapplication-TileImage": "/mstile-270.png",
    "msapplication-TileColor": "#09090b",
    // SEO locale: Foiano della Chiana (Arezzo, Toscana)
    "geo.region": "IT-52",
    "geo.placename": site.address.locality,
    "geo.position": `${site.address.geo.latitude};${site.address.geo.longitude}`,
    ICBM: `${site.address.geo.latitude}, ${site.address.geo.longitude}`,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

// Tema iniziale: preferenza salvata oppure tema di sistema; se l'utente non
// ha mai scelto, segue in tempo reale i cambi del sistema operativo.
const themeInit = `(function(){try{var d=document.documentElement;var mq=window.matchMedia("(prefers-color-scheme: dark)");var saved=localStorage.getItem("aw-theme");var apply=function(dark){d.classList.toggle("dark",dark);};apply(saved?saved==="dark":mq.matches);if(mq.addEventListener){mq.addEventListener("change",function(e){try{if(!localStorage.getItem("aw-theme"))apply(e.matches);}catch(_){}});}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {/* anti-FOUC: il tema viene impostato prima del primo paint. Il tag
            script è serializzato come stringa (innerHTML) e NON è un nodo
            React, così il browser lo esegue al parse senza che React provi
            a "renderizzare" uno script lato client (nessun warning). */}
        <div
          hidden
          dangerouslySetInnerHTML={{ __html: `<script>${themeInit}</script>` }}
        />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
