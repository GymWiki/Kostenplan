import type { Metadata, Viewport } from "next";
import { v2FontClasses } from "@/app/components/landing-v2/fonts";
import "@/app/components/landing-v2/v2.css";
import { LandingSchema } from "@/app/components/landing/landing-schema";
import { V2Header } from "@/app/components/landing-v2/header";
import { V2Footer } from "@/app/components/landing-v2/footer";
import { HomepageInhoud } from "@/app/components/landing-v2/homepage";

const TITLE = "Prijscalculator voor hoveniers | Kostenplan";
const DESCRIPTION = "Online rekentool voor hoveniers: je klanten berekenen zelf de prijs van een schutting, terras of gazon en sturen een aanvraag. Gratis proberen.";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0a100d" },
  ],
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    siteName: "Kostenplan",
    locale: "nl_NL",
    type: "website",
    images: [{ url: "/api/og/landing", width: 1200, height: 630, alt: "Kostenplan: je klant weet de prijs al voordat hij belt." }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/api/og/landing"] },
};

export default function Home() {
  return (
    <div className={`v2 ${v2FontClasses} flex min-h-screen flex-col`}>
      <LandingSchema />
      <V2Header />
      <HomepageInhoud />
      <V2Footer />
    </div>
  );
}
