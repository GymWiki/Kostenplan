import type { Metadata } from "next";
import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { PRIJS_CALCULATOR } from "@/app/components/landing-v2/paginas";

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

export default function PrijsCalculatorPage() {
  return <Pagina inhoud={PRIJS_CALCULATOR} />;
}
