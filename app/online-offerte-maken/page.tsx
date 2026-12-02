import type { Metadata } from "next";
import { HomepagePagina } from "@/app/components/landing-v2/pagina";

const TITLE = "Online een offerte maken, zonder losse PDF's";
const DESCRIPTION =
  "Zo werkt online offerte maken: van prijsberekening door je klant tot een offerte die hij via een eigen link bekijkt en digitaal accepteert.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/online-offerte-maken" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/online-offerte-maken",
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
export default function OnlineOfferteMakenPage() {
  return <HomepagePagina h1="Van prijsberekening naar geaccepteerde offerte, zonder losse PDF’s" />;
}
