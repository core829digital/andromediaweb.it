import type { NextConfig } from "next";

/** Dominio tecnico di Vercel: tutto il traffico viene portato sul dominio ufficiale (no contenuti duplicati). */
const TECHNICAL_HOST = "andromediaweb-it.vercel.app";
const PRODUCTION_ORIGIN = "https://www.andromediaweb.it";

/** Immagini statiche del sito: cache lunga nel browser (i file nuovi hanno nomi nuovi), rivalidazione in background. */
const STATIC_CACHE = "public, max-age=2592000, stale-while-revalidate=86400";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Immagini del portfolio caricate dal backoffice (Convex storage): ridimensionate e servite in AVIF/WebP.
    remotePatterns: [{ protocol: "https", hostname: "**.convex.cloud", pathname: "/api/storage/**" }],
  },
  async redirects() {
    return [
      { source: "/chi-siamo", destination: "/", permanent: true },
      // Il sito si raggiunge SOLO dal dominio ufficiale: l'indirizzo tecnico *.vercel.app reindirizza (308).
      {
        source: "/:path*",
        has: [{ type: "host", value: TECHNICAL_HOST }],
        destination: `${PRODUCTION_ORIGIN}/:path*`,
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/branding/:path*", headers: [{ key: "Cache-Control", value: STATIC_CACHE }] },
      { source: "/works/:path*", headers: [{ key: "Cache-Control", value: STATIC_CACHE }] },
      // Area riservata: mai indicizzata, anche se un link esterno dovesse puntarvi.
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
