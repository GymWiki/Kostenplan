import type { Metadata } from "next";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { Breadcrumbs } from "@/app/components/marketing/breadcrumbs";
import { V2Prijzen, V2Vergelijking } from "@/app/components/landing-v2/prijzen";

export const metadata: Metadata = {
  title: "Prijzen voor Hoveniers",
  description:
    "Bekijk de prijzen van Kostenplan: gratis starten met tot 10 onderdelen, of upgrade naar Plus of Pro voor onbeperkt gebruik en een aanvragenoverzicht.",
  alternates: { canonical: "/prijzen" },
  openGraph: {
    title: "Prijzen voor Hoveniers · Kostenplan",
    description:
      "Gratis starten met tot 10 onderdelen, of upgrade naar Plus of Pro voor onbeperkt gebruik en een aanvragenoverzicht.",
    url: "/prijzen",
    siteName: "Kostenplan",
    locale: "nl_NL",
    type: "website",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Prijzen voor Hoveniers · Kostenplan",
    description:
      "Gratis starten met tot 10 onderdelen, of upgrade naar Plus of Pro voor onbeperkt gebruik en een aanvragenoverzicht.",
    images: ["/opengraph-image"],
  },
};

export default function PrijzenPage() {
  return (
    <MarketingShell>
      <Breadcrumbs items={[{ label: "Prijzen", href: "/prijzen" }]} />
      <main id="main-content" className="flex-1">
        <section id="prijzen" aria-labelledby="h-prijzen" className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pb-28 sm:pt-10">
          <h1 id="h-prijzen" className="mb-4 text-4xl leading-[1.05] sm:text-5xl">
            Kies het pakket dat bij jouw bedrijf past
          </h1>
          <V2Prijzen />
          <V2Vergelijking />
        </section>
      </main>
    </MarketingShell>
  );
}
