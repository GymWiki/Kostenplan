import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { lpFontClasses } from "@/app/components/landing/fonts";
import "@/app/components/landing/landing.css";
import "@/app/components/landing/landing-home.css";
import { LandingSchema } from "@/app/components/landing/landing-schema";
import { LpHeader } from "@/app/components/landing/lp-header";
import { LpFooter } from "@/app/components/landing/lp-footer";
import { CtaLink } from "@/app/components/landing/cta-link";
import { HeroDemo } from "@/app/components/landing/hero-demo";
import { ProbleemModel } from "@/app/components/landing/probleem-model";
import { SectieZoWerktHet } from "@/app/components/landing/sectie-zo-werkt-het";
import { SectieAanvragen } from "@/app/components/landing/sectie-aanvragen";
import { SectiePrijzen } from "@/app/components/landing/sectie-prijzen";
import { SectieVragen } from "@/app/components/landing/sectie-vragen";
import { SectieAfsluiter } from "@/app/components/landing/sectie-afsluiter";
import { GoogleDataSection } from "@/app/components/marketing/google-data-section";
import { DEFINITIE, KOPREGEL } from "@/app/lib/landing/feiten";

const TITLE = "Prijscalculator voor hoveniers | Kostenplan";
const DESCRIPTION = "Online rekentool voor hoveniers: je klanten berekenen zelf de prijs van een schutting, terras of gazon en sturen een aanvraag. Gratis proberen.";

export const viewport: Viewport = { themeColor: "#f3f4ee", colorScheme: "light" };

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    siteName: "Kostenplan",
    locale: "nl_NL",
    type: "website",
    images: [{ url: "/api/og/landing", width: 1200, height: 630, alt: "Kostenplan: je klant weet de prijs al voordat hij belt." }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/api/og/landing"] },
};

const link = "font-semibold underline decoration-lp-bos-700 decoration-2 underline-offset-4";

export default function Home() {
  return (
    <div data-lp data-lp-home className={`lp ${lpFontClasses} flex min-h-screen flex-col`}>
      <LandingSchema />
      <LpHeader />

      <main id="main-content" className="flex-1">
        {/* 1 · HERO: wat het is, voor wie, en meteen de echte rekentool */}
        <section aria-labelledby="h-hero" className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pb-32 sm:pt-20">
          <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
            <div className="lp-hero-in flex flex-col">
              <p className="text-sm font-medium text-lp-bos-700">Rekentool voor hoveniers</p>
              <h1 id="h-hero" className="mt-4 text-[2.5rem] font-semibold leading-[1.04] sm:text-6xl lg:text-[4rem]">
                {KOPREGEL}
              </h1>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-lp-inkt-2 sm:mt-6 sm:text-lg">{DEFINITIE}</p>
              <div className="mt-6 flex flex-col items-start sm:mt-9 gap-4 sm:flex-row sm:items-center sm:gap-6">
                <CtaLink href="/probeer" bron="hero" pijl className="w-full sm:w-fit">
                  Maak je rekentool
                </CtaLink>
                <a href="#zo-werkt-het" className="hidden text-base sm:inline font-semibold text-lp-inkt underline decoration-lp-lijn decoration-2 underline-offset-4 hover:decoration-lp-bos-700">
                  Zo werkt het
                </a>
              </div>
              <p className="mt-3 text-sm text-lp-inkt-2">Gratis proberen, geen account nodig.</p>
            </div>
            <div className="lp-hero-in [animation-delay:120ms]">
              <HeroDemo />
            </div>
          </div>
        </section>

        {/* 2 · HET PROBLEEM */}
        <section id="probleem" aria-labelledby="h-probleem" className="lp-sectie border-t border-lp-lijn">
          <div className="lp-onthul mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <h2 id="h-probleem" className="text-4xl font-semibold leading-[1.05] sm:text-5xl">
                ’s Avonds nog offertes uitrekenen.
              </h2>
              <ul className="mt-9 max-w-xl divide-y divide-lp-lijn border-y border-lp-lijn text-lg">
                {[
                  "Na een dag werken nog prijzen uitrekenen voor aanvragen.",
                  "Prijsaanvragen van mensen die daarna niets afnemen.",
                  "Bellen over een prijs die je klant te hoog vindt.",
                ].map((t) => (
                  <li key={t} className="py-4">
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-8 max-w-xl text-lg text-lp-inkt-2">
                Met een rekentool op je website ziet je klant de prijs voordat hij contact opneemt. Wie dan nog belt, weet wat het ongeveer kost.{" "}
                <Link href="/features/prijsindicatie-tool" className={link}>
                  Hoe een prijsindicatie werkt
                </Link>
                .
              </p>
            </div>
            <div className="lg:col-span-6 lg:pl-8">
              <ProbleemModel />
            </div>
          </div>
        </section>

        {/* 3 · ZO WERKT HET */}
        <div className="lp-onthul border-t border-lp-lijn">
          <SectieZoWerktHet />
        </div>

        {/* 4 · KLANT EN AANVRAAG */}
        <SectieAanvragen />

        {/* 5 · PRIJZEN */}
        <div className="lp-onthul">
          <SectiePrijzen rustig />
        </div>

        {/* 6 · VRAGEN */}
        <div className="border-t border-lp-lijn">
          <SectieVragen />
        </div>

        {/* 7 · AFSLUITER */}
        <SectieAfsluiter />

        {/* Uitleg over Google-gegevens (vereist voor de Google OAuth-verificatie van "Inloggen met Google") */}
        <GoogleDataSection />
      </main>

      <LpFooter />
    </div>
  );
}
