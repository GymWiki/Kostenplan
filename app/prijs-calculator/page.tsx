import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

const TITLE = "Klanten zelf een prijs laten berekenen";
const DESCRIPTION =
  "Waarom en hoe je bezoekers op je website zelf een prijsindicatie laat berekenen, met een concreet rekenvoorbeeld en wat je nodig hebt om te starten.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/prijs-calculator" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/prijs-calculator",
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
export default function PrijsCalculatorPage() {
  return <HomepagePagina h1="Laat klanten zelf een prijs berekenen" />;
}
