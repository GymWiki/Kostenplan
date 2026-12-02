import type { Metadata } from "next";
import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { VOORBEELDEN_REKENTOOLS } from "@/app/components/landing-v2/paginas";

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

export default function VoorbeeldenRekentoolsPage() {
  return <Pagina inhoud={VOORBEELDEN_REKENTOOLS} />;
}
