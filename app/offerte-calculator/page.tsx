import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

const TITLE = "Offerte calculator: automatisch offertes voorbereiden";
const DESCRIPTION =
  "Een offerte calculator laat klanten zelf een prijs berekenen én een offerte aanvragen. Ontdek het verschil met een offerteprogramma en hoe je offertes automatiseert.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/offerte-calculator" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/offerte-calculator",
    siteName: "Kostenplan",
    locale: "nl_NL",
    type: "website",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

// Toont precies de inhoud van de homepage, met een eigen kop.
export default function OfferteCalculatorPage() {
  return <HomepagePagina h1="Een offerte calculator: rekenen én aanvragen in één stap" />;
}
