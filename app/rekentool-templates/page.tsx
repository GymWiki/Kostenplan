import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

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

// Toont precies de inhoud van de homepage, met een eigen kop.
export default function RekentoolTemplatesPage() {
  return <HomepagePagina h1="Rekentool templates voor vakbedrijven" />;
}
