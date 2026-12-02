import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { ListChecks, Euro, Palette, Globe, Moon, Hourglass, PhoneOff, Calculator, Inbox, FileText, Coins, Truck, Eye } from "lucide-react";
import { v2FontClasses } from "@/app/components/landing-v2/fonts";
import "@/app/components/landing-v2/v2.css";
import { LandingSchema } from "@/app/components/landing/landing-schema";
import { V2Header } from "@/app/components/landing-v2/header";
import { V2Footer } from "@/app/components/landing-v2/footer";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { HeroDevices } from "@/app/components/landing-v2/devices";
import { V2Prijzen } from "@/app/components/landing-v2/prijzen";
import { V2Vragen } from "@/app/components/landing-v2/vragen";
import { V2GoogleUitleg } from "@/app/components/landing-v2/google-uitleg";
import { WebsiteInvoer } from "@/app/components/landing/website-invoer";
import { WEBSITEBOUWERS } from "@/app/lib/landing/feiten";

const TITLE = "Prijscalculator voor hoveniers | Kostenplan";
const DESCRIPTION = "Online rekentool voor hoveniers: je klanten berekenen zelf de prijs van een schutting, terras of gazon en sturen een aanvraag. Gratis proberen.";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0a100d" },
  ],
  colorScheme: "light dark",
};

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

const KAART = {
  licht: { kaart: "v2-card", chip: "v2-chip", tekst: "v2-ink2" },
  zacht: { kaart: "v2-soft rounded-3xl border v2-bd", chip: "v2-chip v2-chip-solid", tekst: "v2-ink2" },
  donker: { kaart: "v2-lit rounded-3xl", chip: "v2-chip !bg-white/10 !text-(--v2-mint)", tekst: "text-[#cfe7d8]" },
} as const;

const VRIJHEID = [
  {
    icoon: Coins,
    titel: "Je eigen prijzen en werktempo",
    tekst: "Zet je eigen materiaalprijzen erin, hoeveel je in een dagdeel doet en wat je per dagdeel rekent.",
  },
  {
    icoon: Truck,
    titel: "Je eigen vaste kosten",
    tekst: "Stel per onderdeel je voorrijkosten en transport in.",
  },
  {
    icoon: Eye,
    titel: "Jij bepaalt wat je klant ziet",
    tekst: "Zet onderdelen aan of uit, wijzig de volgorde, voeg zelf een onderdeel toe en kies hoe je klant ze ziet: als kaarten, lijst of dropdown.",
  },
];

const FLOW = [
  { icoon: Calculator, titel: "Je klant berekent zijn prijs", tekst: "Op jouw website, met jouw prijzen." },
  { icoon: Inbox, titel: "Jij krijgt de aanvraag", tekst: "Met maten, materiaal, prijs en gegevens." },
  { icoon: FileText, titel: "Je verstuurt de offerte", tekst: "Nadat je de conceptofferte hebt gecontroleerd." },
];

const PROBLEMEN = [
  {
    icoon: Moon,
    stijl: "licht",
    titel: "Geen offertes meer uitrekenen na werktijd.",
    tekst: "Je klant rekent zelf. Jij krijgt een aanvraag met een conceptofferte die je alleen nog controleert.",
  },
  {
    icoon: Hourglass,
    stijl: "zacht",
    titel: "Minder tijd kwijt aan aanvragen die niets opleveren.",
    tekst: "Je klant ziet de prijs voordat hij contact opneemt. Wie dan een aanvraag stuurt, weet wat het ongeveer kost.",
  },
  {
    icoon: PhoneOff,
    stijl: "donker",
    titel: "Minder bellen over de prijs.",
    tekst: "De prijsindicatie staat al op je website, dus een prijs komt niet meer als verrassing in het gesprek.",
  },
];

const STAPPEN = [
  {
    icoon: ListChecks,
    anker: "onderdelen",
    titel: "Kies je onderdelen",
    tekst: "Vink aan wat je doet: schutting, bestrating, graszoden, vlonder. Je krijgt meteen een werkende rekentool met voorbeeldprijzen, zonder iets te hoeven bouwen.",
  },
  {
    icoon: Euro,
    anker: "prijzen-instellen",
    titel: "Vul je prijzen in",
    tekst: "Zet je eigen materiaalprijzen erin, hoeveel je in een dagdeel doet en wat je per dagdeel rekent. Voorbeeldprijzen zijn gemarkeerd tot je ze hebt aangepast.",
  },
  {
    icoon: Palette,
    anker: "huisstijl",
    titel: "Maak hem van jou",
    tekst: "Vul je website in en Kostenplan haalt je logo en hoofdkleur op. Eigen logo en kleuren in een gepubliceerde rekentool zijn onderdeel van Plus en Pro.",
  },
  {
    icoon: Globe,
    anker: "website-plaatsen",
    titel: "Zet hem op je website",
    tekst: `Plaats de rekentool op je website of deel de link. Het werkt op elke website, bijvoorbeeld op ${WEBSITEBOUWERS.slice(0, -1).join(", ")} of ${WEBSITEBOUWERS.at(-1)}. Insluiten is onderdeel van Pro; een link werkt in elk pakket.`,
  },
];

// Design read: B2B SaaS-landing voor hoveniers (ondernemers, geen techneuten), rustige Linear/Stripe-taal.
// Dials: VARIANCE 5, MOTION 4, DENSITY 3. Eén accent (bosgroen), één radius-systeem (kaarten 24px, bediening pil).
export default function Nieuw() {
  return (
    <div className={`v2 ${v2FontClasses} flex min-h-screen flex-col`}>
      <LandingSchema />
      <V2Header />

      <main id="main-content" className="flex-1">
        {/* HERO */}
        <div className="v2-hero-bg">
          <section aria-labelledby="h-hero" className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
              <div className="flex flex-col items-start">
                <p className="v2-eyebrow v2-in" style={{ ["--d" as string]: 0 }}>Rekentool voor hoveniers</p>
                <h1 id="h-hero" className="mt-3 text-[2.5rem] leading-[1.06] sm:text-6xl lg:text-5xl">
                  Laat klanten zelf hun prijs berekenen
                </h1>
                <div className="v2-in mt-6 flex max-w-xl flex-col gap-3 text-[15px] leading-relaxed v2-ink2 sm:text-base" style={{ ["--d" as string]: 140 }}>
                  <p>Kostenplan is een online rekentool voor hoveniers. Klanten berekenen op jouw website zelf de kosten van bijvoorbeeld een schutting, terras of gazon.</p>
                  <p>De klant vult zijn wensen en maten in en ziet direct een prijsindicatie en kan vervolgens eenvoudig een aanvraag versturen.</p>
                  <p className="font-bold text-(--v2-ink)">Minder rekenwerk, meer concrete aanvragen</p>
                </div>
                <div className="v2-in mt-8 w-full sm:w-auto" style={{ ["--d" as string]: 280 }}>
                  <V2Cta href="/probeer" bron="hero" className="w-full sm:w-auto">
                    Maak rekentool
                  </V2Cta>
                </div>
              </div>
              <div className="min-w-0">
                <HeroDevices />
              </div>
            </div>
          </section>
        </div>

        {/* NOOIT MEER */}
        <section aria-labelledby="h-probleem" className="border-t v2-bd">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-probleem" className="text-4xl leading-[1.05] sm:text-5xl">
              Meer tijd voor je vak
            </h2>
            <ul className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
              {PROBLEMEN.map((p, i) => {
                const k = KAART[p.stijl as keyof typeof KAART];
                return (
                  <li key={p.titel} style={{ ["--i" as string]: i }} className={`${k.kaart} v2-onthul flex flex-col p-7`}>
                    <span className={k.chip}>
                      <p.icoon aria-hidden="true" className="h-6 w-6" />
                    </span>
                    <h3 className="mt-5 text-xl leading-snug">{p.titel}</h3>
                    <p className={`mt-3 text-base leading-relaxed ${k.tekst}`}>{p.tekst}</p>
                  </li>
                );
              })}
            </ul>
            <p className="mt-12 max-w-2xl text-lg v2-ink2">
              Met een rekentool op je website ziet je klant de prijs voordat hij contact opneemt. Dat scheelt rekenwerk en telefoontjes.{" "}
              <Link href="/features/prijsindicatie-tool" className="v2-link">
                Hoe een prijsindicatie werkt
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ZO WERKT HET: een echte volgorde, dus een verticale lijn */}
        <section id="zo-werkt-het" aria-labelledby="h-zo" className="v2-soft">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
            <h2 id="h-zo" className="text-4xl leading-[1.05] sm:text-5xl lg:sticky lg:top-28 lg:self-start">
              In vier stappen staat je rekentool online
            </h2>
            <ol className="v2-lijn-v flex flex-col gap-10">
              {STAPPEN.map((s, i) => (
                <li key={s.titel} id={s.anker} style={{ ["--i" as string]: i }} className="v2-onthul relative flex gap-6">
                  <span className="v2-chip v2-chip-solid relative">
                    <s.icoon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div className="pt-1.5">
                    <h3 className="text-xl">{s.titel}</h3>
                    <p className="mt-2 max-w-xl text-base leading-relaxed v2-ink2">{s.tekst}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* EDITOR: hoe makkelijk het is, en hoeveel vrijheid de hovenier heeft */}
        <section id="editor" aria-labelledby="h-editor" className="border-t v2-bd">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-editor" className="max-w-2xl text-4xl leading-[1.05] sm:text-5xl">
              Zo gemaakt, helemaal van jou
            </h2>
            <p className="mt-6 max-w-2xl text-lg v2-ink2">Kies je onderdelen en je ziet meteen je rekentool, zoals je klant hem ziet. Daarna stel je alles zelf in.</p>

            <div
              className="v2-ed v2-onthul mt-14"
              role="img"
              aria-label="De editor van Kostenplan op een computerscherm en op een telefoon. Je ziet de instellingen van het onderdeel Bestrating en terras: zichtbaarheid, rekenmethode, materialen en prijzen, werktempo en vaste kosten."
            >
              <div aria-hidden="true">
                <div className="ed-mon">
                  <div className="ed-mon-body">
                    <Image src="/landing/editor-desktop.webp" alt="" width={1920} height={1120} unoptimized sizes="(min-width: 1024px) 900px, 100vw" />
                  </div>
                  <div className="ed-neck" />
                  <div className="ed-base" />
                </div>
                <div className="ed-phone">
                  <span className="ed-notch" />
                  <div className="ed-screen">
                    <Image src="/landing/editor-mobiel.webp" alt="" width={780} height={1688} unoptimized sizes="(min-width: 1024px) 260px, 36vw" />
                  </div>
                </div>
              </div>
            </div>

            <ul className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
              {VRIJHEID.map((v, i) => (
                <li key={v.titel} style={{ ["--i" as string]: i }} className="v2-onthul border-t v2-bd pt-6">
                  <span className="flex items-center gap-3 text-(--v2-accent)">
                    <v.icoon aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-4 text-xl">{v.titel}</h3>
                  <p className="mt-2 text-base leading-relaxed v2-ink2">{v.tekst}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* KLANT EN AANVRAAG */}
        <section id="aanvragen" aria-labelledby="h-klant" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <h2 id="h-klant" className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl">
            Hij rekent op jouw site. Ook als jij niet werkt.
          </h2>
          <div className="mt-8 flex max-w-2xl flex-col gap-5 text-lg v2-ink2">
            <p>Je klant berekent in een minuut zijn prijs op jouw website en stuurt een aanvraag, ook ’s avonds en in het weekend. Jij hoeft niet te bellen en niets uit te rekenen.</p>
            <p>
              Een aanvraag komt binnen met alles wat je nodig hebt: de maten, het gekozen materiaal, de prijs die je klant al gezien heeft en zijn gegevens. Jij past de conceptofferte aan en verstuurt hem pas als hij klopt.{" "}
              <Link href="/online-offerte-maken" className="v2-link">
                Online offerte maken
              </Link>
              .
            </p>
            <p className="text-sm">Aanvragen en offertes zijn onderdeel van Plus en Pro.</p>
          </div>

          <ol className="v2-lijn-h mt-14 grid gap-8 md:grid-cols-3 md:gap-8" aria-label="Van prijs naar offerte">
            {FLOW.map((f, i) => (
              <li key={f.titel} style={{ ["--i" as string]: i }} className="v2-onthul relative flex items-start gap-4 md:flex-col md:gap-0">
                <span className="v2-chip v2-chip-solid relative !h-14 !w-14 md:!h-20 md:!w-20 md:!rounded-3xl">
                  <f.icoon aria-hidden="true" className="h-7 w-7 md:h-9 md:w-9" strokeWidth={1.75} />
                </span>
                <div className="pt-1 md:pt-0">
                  <h3 className="text-lg md:mt-6">{f.titel}</h3>
                  <p className="mt-1.5 text-base v2-ink2">{f.tekst}</p>
                </div>
              </li>
            ))}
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
          <div className="v2-onthul v2-lit on-deep mx-auto grid max-w-6xl grid-cols-1 gap-10 rounded-[1.75rem] px-5 py-14 sm:rounded-[2.25rem] sm:px-12 sm:py-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end lg:gap-16">
            <div>
              <h2 id="h-afsluiter" className="text-4xl leading-[1.05] text-white sm:text-5xl">
                Bouw je rekentool vanavond nog.
              </h2>
              <p className="mt-4 max-w-xl text-lg text-[#cfe7d8]">Vul je website in en je ziet je rekentool met je eigen logo en kleuren. Gratis, zonder account.</p>
            </div>
            <div className="flex flex-col gap-5">
              <div className="v2-invoer"><WebsiteInvoer bron="afsluiter" op="groen" /></div>
              <V2Cta href="/probeer" bron="afsluiter" variant="licht" className="w-full sm:w-fit">
                Maak rekentool, zonder website invullen
              </V2Cta>
            </div>
          </div>
        </section>

        {/* Uitleg over Google-gegevens (vereist voor de Google OAuth-verificatie van "Inloggen met Google") */}
        <V2GoogleUitleg />
      </main>

      <V2Footer />
    </div>
  );
}
