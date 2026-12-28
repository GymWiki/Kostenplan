import type { Metadata } from "next";
import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { ONLINE_OFFERTE_MAKEN } from "@/app/components/landing-v2/paginas";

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

export default function OnlineOfferteMakenPage() {
  return <Pagina inhoud={ONLINE_OFFERTE_MAKEN} />;
}
