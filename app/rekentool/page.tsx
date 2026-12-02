import type { Metadata } from "next";
import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { REKENTOOL } from "@/app/components/landing-v2/paginas";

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

export default function RekentoolPage() {
  return <Pagina inhoud={REKENTOOL} />;
}
