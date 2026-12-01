import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ListChecks, Euro, Palette, Globe, Moon, UserX, PhoneOff } from "lucide-react";
import { v2FontClasses } from "@/app/nieuw/fonts";
import "@/app/nieuw/v2.css";
import { LandingSchema } from "@/app/components/landing/landing-schema";
import { V2Header } from "@/app/components/landing-v2/header";
import { V2Footer } from "@/app/components/landing-v2/footer";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { Demo } from "@/app/components/landing-v2/demo";
import { V2Prijzen } from "@/app/components/landing-v2/prijzen";
import { V2Vragen } from "@/app/components/landing-v2/vragen";
import { WebsiteInvoer } from "@/app/components/landing/website-invoer";
import { HOVENIER_PRESETS } from "@/app/lib/presets";
import { WEBSITEBOUWERS } from "@/app/lib/landing/feiten";

const TITLE = "Prijscalculator voor hoveniers | Kostenplan";
const DESCRIPTION = "Online rekentool voor hoveniers: je klanten berekenen zelf de prijs van een schutting, terras of gazon en sturen een aanvraag. Gratis proberen.";

export const viewport: Viewport = { themeColor: "#f5f7f5", colorScheme: "light" };

// Ontwerpvoorstel (v2). Tot de keuze is gemaakt niet indexeren; de canonical blijft de huidige homepage.
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  robots: { index: false, follow: false },
};

const PROBLEMEN = [
  {
    icoon: Moon,
    titel: "Na een dag werken nog prijzen uitrekenen voor aanvragen.",
    tekst: "Je klant rekent zelf. Jij krijgt een aanvraag met een conceptofferte die je alleen nog controleert.",
  },
  {
    icoon: UserX,
    titel: "Prijsaanvragen van mensen die daarna niets afnemen.",
    tekst: "Je klant ziet de prijs voordat hij contact opneemt. Wie dan een aanvraag stuurt, weet wat het ongeveer kost.",
  },
  {
    icoon: PhoneOff,
    titel: "Bellen over een prijs die je klant te hoog vindt.",
    tekst: "De prijsindicatie staat al op je website, dus een prijs komt niet meer als verrassing in het gesprek.",
  },
];

const STAPPEN = [
  {
    icoon: ListChecks,
    titel: "Kies je onderdelen",
    tekst: "Vink aan wat je doet: schutting, bestrating, graszoden, vlonder. Je krijgt meteen een werkende rekentool met voorbeeldprijzen, zonder iets te hoeven bouwen.",
  },
  {
    icoon: Euro,
    titel: "Vul je prijzen in",
    tekst: "Zet je eigen materiaalprijzen erin, hoeveel je in een dagdeel doet en wat je per dagdeel rekent. Voorbeeldprijzen zijn gemarkeerd tot je ze hebt aangepast.",
  },
  {
    icoon: Palette,
    titel: "Maak hem van jou",
    tekst: "Vul je website in en Kostenplan haalt je logo en hoofdkleur op. Eigen logo en kleuren in een gepubliceerde rekentool zijn onderdeel van Plus en Pro.",
  },
  {
    icoon: Globe,
    titel: "Zet hem op je website",
    tekst: `Plaats de rekentool op je website of deel de link. Het werkt met ${WEBSITEBOUWERS.slice(0, -1).join(", ")} en ${WEBSITEBOUWERS.at(-1)}. Insluiten is onderdeel van Pro; een link werkt in elk pakket.`,
  },
];

export default function Nieuw() {
  return (
    <div className={`v2 ${v2FontClasses} flex min-h-screen flex-col`}>
      <LandingSchema />
      <V2Header />

      <main id="main-content" className="flex-1">
        {/* HERO: wat het is, voor wie, en meteen het product */}
        <section aria-labelledby="h-hero" className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <div className="v2-opkomen flex flex-col items-start">
              <p className="v2-eyebrow">Rekentool voor hoveniers</p>
              <h1 id="h-hero" className="mt-3 text-[2.5rem] leading-[1.04] sm:text-6xl lg:text-[3.25rem] xl:text-6xl">
                Laat klanten zelf hun prijs berekenen
              </h1>
              <div className="mt-6 flex max-w-xl flex-col gap-3 text-[15px] leading-relaxed v2-ink2 sm:text-base">
                <p>Kostenplan is een online rekentool voor hoveniers. Klanten berekenen op jouw website zelf de kosten van bijvoorbeeld een schutting, terras of gazon.</p>
                <p>De klant vult zijn wensen en maten in en ziet direct een prijsindicatie en kan vervolgens eenvoudig een aanvraag versturen.</p>
                <p className="font-bold text-(--v2-ink)">Minder rekenwerk, meer concrete aanvragen</p>
              </div>
              <div className="mt-8 flex w-full flex-col items-start gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-5">
                <V2Cta href="/probeer" bron="hero" className="w-full sm:w-auto">
                  Maak je rekentool
                </V2Cta>
                <p className="text-sm v2-ink2">Gratis proberen, geen account nodig.</p>
              </div>
            </div>
            <div className="v2-opkomen min-w-0 [animation-delay:120ms]">
              <Demo />
              <p className="mt-4 text-sm v2-ink2">Probeer het zelf: kies een onderdeel, wijzig de maat en verstuur de aanvraag.</p>
            </div>
          </div>
        </section>

        {/* HET PROBLEEM */}
        <section aria-labelledby="h-probleem" className="border-t v2-bd">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-probleem" className="text-4xl leading-[1.05] sm:text-5xl">
              Nooit meer
            </h2>
            <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-12">
              {PROBLEMEN.map((p) => (
                <li key={p.titel} className="flex flex-col">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--v2-soft) text-(--v2-green)">
                    <p.icoon aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-xl leading-snug">{p.titel}</h3>
                  <p className="mt-3 text-base leading-relaxed v2-ink2">{p.tekst}</p>
                </li>
              ))}
            </ul>
            <p className="mt-12 text-lg v2-ink2">
              Met een rekentool op je website ziet je klant de prijs voordat hij contact opneemt. Wie dan nog belt, weet wat het ongeveer kost.{" "}
              <Link href="/features/prijsindicatie-tool" className="v2-link">
                Hoe een prijsindicatie werkt
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ZO WERKT HET */}
        <section id="zo-werkt-het" aria-labelledby="h-zo" className="v2-soft">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-zo" className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl">
              In vier stappen staat je rekentool online
            </h2>
            <ol className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {STAPPEN.map((s, n) => (
                <li key={s.titel} className="flex flex-col">
                  <span className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-(--v2-deep) text-[#cdeed9]">
                      <s.icoon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="v2-mono text-sm v2-ink2">Stap {n + 1}</span>
                  </span>
                  <h3 className="mt-5 text-xl">{s.titel}</h3>
                  <p className="mt-2 text-base leading-relaxed v2-ink2">{s.tekst}</p>
                </li>
              ))}
            </ol>

            <div className="mt-16 border-t v2-bd pt-10">
              <h3 className="text-lg">Hier begin je mee</h3>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Onderdelen waarmee je begint">
                {HOVENIER_PRESETS.map((p) => (
                  <li key={p.id} className="v2-surface rounded-full border v2-bd px-4 py-2 text-sm font-medium">
                    {p.naam}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-base v2-ink2">
                Je past ze aan of voegt er zelf een toe.{" "}
                <Link href="/voorbeelden-rekentools" className="v2-link">
                  Voorbeelden van rekentools
                </Link>{" "}
                ·{" "}
                <Link href="/rekentool-op-eigen-website" className="v2-link">
                  Rekentool op je eigen website zetten
                </Link>
              </p>
            </div>
          </div>
        </section>

        {/* KLANT EN AANVRAAG */}
        <section aria-labelledby="h-klant" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <h2 id="h-klant" className="text-4xl leading-[1.05] sm:text-5xl lg:col-span-6">
              Hij rekent op jouw site. Ook als jij niet werkt.
            </h2>
            <div className="lg:col-span-6">
              <p className="text-lg v2-ink2">Je klant berekent in een minuut zijn prijs op jouw website en stuurt een aanvraag, ook ’s avonds en in het weekend. Jij hoeft niet te bellen en niets uit te rekenen.</p>
              <p className="mt-5 text-lg v2-ink2">
                Een aanvraag komt binnen met alles wat je nodig hebt: de maten, het gekozen materiaal, de prijs die je klant al gezien heeft en zijn gegevens. Jij past de conceptofferte aan en verstuurt hem pas als hij klopt.{" "}
                <Link href="/online-offerte-maken" className="v2-link">
                  Online offerte maken
                </Link>
                .
              </p>
              <p className="mt-5 text-sm v2-ink2">Aanvragen en offertes zijn onderdeel van Plus en Pro.</p>
            </div>
          </div>
        </section>

        {/* PRIJZEN */}
        <section id="prijzen" aria-labelledby="h-prijzen" className="border-t v2-bd">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-prijzen" className="mb-4 text-4xl leading-[1.05] sm:text-5xl">
              Wat Kostenplan kost
            </h2>
            <V2Prijzen />
          </div>
        </section>

        {/* VRAGEN */}
        <section id="vragen" aria-labelledby="h-vragen" className="v2-soft">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-vragen" className="mb-10 text-4xl leading-[1.05] sm:text-5xl">
              Vragen van hoveniers
            </h2>
            <V2Vragen />
          </div>
        </section>

        {/* AFSLUITER */}
        <section aria-labelledby="h-afsluiter" className="px-3 py-3 sm:px-6 sm:py-6">
          <div className="v2-deep on-deep mx-auto grid max-w-6xl grid-cols-1 gap-10 rounded-[1.75rem] px-5 py-14 sm:rounded-[2.25rem] sm:px-12 sm:py-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end lg:gap-16">
            <div>
              <h2 id="h-afsluiter" className="text-4xl leading-[1.05] text-white sm:text-5xl">
                Bouw je rekentool vanavond nog.
              </h2>
              <p className="mt-4 max-w-xl text-lg text-[#cfe7d8]">Vul je website in en je ziet je rekentool met je eigen logo en kleuren. Gratis, zonder account.</p>
            </div>
            <div className="flex flex-col gap-5">
              <WebsiteInvoer bron="afsluiter" op="groen" />
              <V2Cta href="/probeer" bron="afsluiter" variant="licht" className="w-full sm:w-fit">
                Maak je rekentool, zonder website invullen
              </V2Cta>
            </div>
          </div>
        </section>
      </main>

      <V2Footer />
    </div>
  );
}
