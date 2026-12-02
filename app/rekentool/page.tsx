import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

const TITLE = "Rekentool voor je website maken";
const DESCRIPTION =
  "Bouw zelf een rekentool waarmee klanten direct een prijsindicatie berekenen — zonder programmeerkennis. Ontdek wat een rekentool is en hoe je er één maakt met Kostenplan.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/rekentool" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/rekentool",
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
export default function RekentoolPage() {
  return <HomepagePagina h1="Een rekentool voor je website, gebouwd voor hoveniers" />;
}
