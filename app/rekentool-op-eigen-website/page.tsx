import type { Metadata } from "next";
import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { REKENTOOL_OP_EIGEN_WEBSITE } from "@/app/components/landing-v2/paginas";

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

export default function RekentoolOpEigenWebsitePage() {
  return <Pagina inhoud={REKENTOOL_OP_EIGEN_WEBSITE} />;
}
