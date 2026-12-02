import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

const TITLE = "Voorbeelden van rekentools voor websites";
const DESCRIPTION =
  "Bekijk voorbeelden van rekentools voor hoveniers: tuinaanleg, schutting, bestrating en kunstgras.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/voorbeelden-rekentools" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/voorbeelden-rekentools",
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
export default function VoorbeeldenRekentoolsPage() {
  return <HomepagePagina h1="Voorbeelden van rekentools voor websites" />;
}
