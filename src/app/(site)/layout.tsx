import type { ReactNode } from "react";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { Tracker } from "@/components/site/tracker";
import { CookieBanner } from "@/components/site/cookie-banner";
import { GoogleAnalytics } from "@/components/site/google-analytics";
import { getGlobal } from "@/lib/site-settings";
import { JsonLd, organizationGraph, websiteGraph } from "@/lib/seo";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const global = await getGlobal();
  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={[organizationGraph(), websiteGraph()]} />
      <Nav />
      <main className="relative flex-1">{children}</main>
      <Footer info={global} />
      <Tracker />
      <GoogleAnalytics />
      <CookieBanner />
    </div>
  );
}
