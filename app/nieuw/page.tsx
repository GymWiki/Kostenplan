import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ListChecks, Euro, Palette, Globe, Moon, UserX, PhoneOff, Check, Calculator, Inbox, FileText, ArrowRight, ArrowDown } from "lucide-react";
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
        <div className="v2-hero-bg">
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
            <div className="v2-opkomen v2-glow min-w-0 [animation-delay:120ms]">
              <Demo />
              <p className="mt-4 text-sm v2-ink2">Probeer het zelf: kies een onderdeel, wijzig de maat en verstuur de aanvraag.</p>
            </div>
          </div>

          <ul className="mt-16 grid gap-3 border-t v2-bd pt-8 text-sm sm:grid-cols-3 sm:gap-8" aria-label="Kort samengevat">
            {[
              "Gratis proberen, geen account nodig",
              `Werkt op ${WEBSITEBOUWERS.slice(0, -1).join(", ")} en ${WEBSITEBOUWERS.at(-1)}`,
              "Maandelijks opzegbaar",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5 font-medium">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--v2-green) text-white">
                  <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </section>
        </div>

        {/* HET PROBLEEM */}
        <section aria-labelledby="h-probleem" className="border-t v2-bd">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-probleem" className="text-4xl leading-[1.05] sm:text-5xl">
              Nooit meer
            </h2>
            <ul className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
              {PROBLEMEN.map((p) => (
                <li key={p.titel} className="v2-card v2-card-hover v2-onthul flex flex-col p-7">
                  <span className="v2-chip">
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
            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STAPPEN.map((s, n) => (
                <li key={s.titel} className="v2-card v2-card-hover v2-onthul flex flex-col p-6">
                  <span className="flex items-center justify-between gap-3">
                    <span className="v2-chip">
                      <s.icoon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="v2-mono text-xs v2-ink2">Stap {n + 1}</span>
                  </span>
                  <h3 className="mt-5 text-xl">{s.titel}</h3>
                  <p className="mt-2 text-base leading-relaxed v2-ink2">{s.tekst}</p>
                </li>
              ))}
            </ol>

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

          <ol className="mt-14 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:gap-4" aria-label="Van prijs naar offerte">
            {[
              { icoon: Calculator, titel: "Je klant berekent zijn prijs", tekst: "Op jouw website, met jouw prijzen." },
              { icoon: Inbox, titel: "Jij krijgt de aanvraag", tekst: "Met maten, materiaal, prijs en gegevens." },
              { icoon: FileText, titel: "Je verstuurt de offerte", tekst: "Nadat je de conceptofferte hebt gecontroleerd." },
            ].flatMap((f, n) => {
              const kaart = (
                <li key={f.titel} className="v2-card v2-onthul flex items-start gap-4 p-5">
                  <span className="v2-chip shrink-0">
                    <f.icoon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-semibold tracking-tight">{f.titel}</span>
                    <span className="mt-1 block text-sm v2-ink2">{f.tekst}</span>
                  </span>
                </li>
              );
              return n < 2
                ? [kaart, <li key={`pijl-${n}`} aria-hidden="true" className="flex items-center justify-center text-(--v2-green)"><ArrowRight className="hidden h-5 w-5 md:block" /><ArrowDown className="h-5 w-5 md:hidden" /></li>]
                : [kaart];
            })}
          </ol>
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
          <div className="v2-lit on-deep mx-auto grid max-w-6xl grid-cols-1 gap-10 overflow-hidden rounded-[1.75rem] px-5 py-14 sm:rounded-[2.25rem] sm:px-12 sm:py-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end lg:gap-16">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[radial-gradient(closest-side,rgb(143_227_180/0.28),transparent)] blur-2xl" />
            <div className="relative">
              <h2 id="h-afsluiter" className="text-4xl leading-[1.05] text-white sm:text-5xl">
                Bouw je rekentool vanavond nog.
              </h2>
              <p className="mt-4 max-w-xl text-lg text-[#cfe7d8]">Vul je website in en je ziet je rekentool met je eigen logo en kleuren. Gratis, zonder account.</p>
            </div>
            <div className="relative flex flex-col gap-5">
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
