import type { Metadata, Viewport } from "next";
import { EnquiryDrawer } from "@/components/EnquiryDrawer";
import { FloatingActions } from "@/components/FloatingActions";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import { getSettings, siteUrl } from "@/lib/api";
import "./globals.css";
import "./enhance.css";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${s.shopName} — Bhavnagar`, template: `%s | ${s.shopName}` },
    description: s.heroSubtitle ?? "Healthcare, cosmetics and personal-care products from your trusted neighbourhood pharmacy in Bhavnagar.",
    openGraph: { siteName: s.shopName, type: "website", locale: "en_IN" },
  };
}

export const viewport: Viewport = { themeColor: "#133a8a" };
// Render per request (API data itself is cached 30–60s), so builds don't need the API running.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <html lang="en">
      <body>
        <Providers settings={settings}>
          <Header />
          <main className="page">{children}</main>
          <Footer />
          <EnquiryDrawer />
          <FloatingActions />
        </Providers>
      </body>
    </html>
  );
}
