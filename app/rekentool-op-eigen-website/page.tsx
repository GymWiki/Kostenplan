import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

const TITLE = "Rekentool op je eigen website plaatsen";
const DESCRIPTION =
  "Zo voeg je een rekentool toe aan je eigen website: met een korte insluitcode of een directe link, zonder ontwikkelaar of hosting. Werkt op WordPress, Wix en elk ander platform.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/rekentool-op-eigen-website" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/rekentool-op-eigen-website",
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
export default function RekentoolOpEigenWebsitePage() {
  return <HomepagePagina h1="Zo plaats je een rekentool op je eigen website" />;
}
