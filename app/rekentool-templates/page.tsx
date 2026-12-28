import type { Metadata } from "next";
import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { REKENTOOL_TEMPLATES } from "@/app/components/landing-v2/paginas";

const TITLE = "Rekentool templates voor vakbedrijven";
const DESCRIPTION =
  "Bekijk de kant-en-klare rekentool templates in Kostenplan, voor hoveniers — van tuinaanleg tot schutting en bestrating. Pas een sjabloon aan met je eigen prijzen en zet 'm op je website.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/rekentool-templates" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/rekentool-templates",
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

export default function RekentoolTemplatesPage() {
  return <Pagina inhoud={REKENTOOL_TEMPLATES} />;
}
