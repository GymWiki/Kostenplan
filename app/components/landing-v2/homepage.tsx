import Image from "next/image";
import Link from "next/link";
import { ListChecks, Euro, Palette, Globe, Moon, Hourglass, Tag, Calculator, Inbox, FileText, Coins, Truck, Eye } from "lucide-react";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { HeroDevices } from "@/app/components/landing-v2/devices";
import { V2Prijzen, V2Vergelijking } from "@/app/components/landing-v2/prijzen";
import { V2Vragen } from "@/app/components/landing-v2/vragen";
import { V2GoogleUitleg } from "@/app/components/landing-v2/google-uitleg";
import { V2WebsiteInvoer } from "@/app/components/landing-v2/website-invoer";
import { WEBSITEBOUWERS } from "@/app/lib/landing/feiten";

const KAART = {
  licht: { kaart: "v2-card", chip: "v2-chip", tekst: "v2-ink2" },
  zacht: { kaart: "v2-soft rounded-3xl border v2-bd", chip: "v2-chip v2-chip-solid", tekst: "v2-ink2" },
  donker: { kaart: "v2-lit rounded-3xl", chip: "v2-chip !bg-white/10 !text-(--v2-mint)", tekst: "text-[#dbe8c0]" },
} as const;

const VRIJHEID = [
  {
    icoon: Coins,
    titel: "Bepaal je eigen prijzen en werktempo",
    tekst: "Stel je materiaalprijzen en tarieven per uur of dagdeel in en geef aan hoeveel werk je per uur of dagdeel uitvoert.",
  },
  {
    icoon: Truck,
    titel: "Stel je eigen vaste kosten in",
    tekst: "Voeg per onderdeel je eigen voorrij- en transportkosten toe, afgestemd op jouw bedrijfsvoering.",
  },
  {
    icoon: Eye,
    titel: "Jij bepaalt wat je klant ziet",
    tekst: "Voeg onderdelen toe, schakel ze in of uit, wijzig de volgorde en bepaal zelf hoe je ze presenteert: als kaarten, lijst of keuzemenu.",
  },
];

const FLOW = [
  { icoon: Calculator, titel: "Je klant berekent", tekst: "Op jouw website, met jouw tarieven." },
  { icoon: Inbox, titel: "Jij ontvangt", tekst: "Een complete aanvraag met alle benodigde gegevens." },
  { icoon: FileText, titel: "Jij handelt af", tekst: "Van conceptofferte tot definitieve factuur." },
];

const PROBLEMEN = [
  {
    icoon: Moon,
    stijl: "licht",
    titel: "Minder rekenwerk na werktijd",
    tekst: "Je klant rekent zelf. Jij ontvangt een aanvraag met een conceptofferte die je alleen nog hoeft te controleren.",
  },
  {
    icoon: Hourglass,
    stijl: "zacht",
    titel: "Minder tijd kwijt, meer concrete aanvragen",
    tekst: "Je ontvangt direct een aanvraag met de projectwensen van je klant. Zo besteed je minder tijd aan het achterhalen van informatie en kun je sneller aan de slag.",
  },
  {
    icoon: Tag,
    stijl: "donker",
    titel: "Minder verrassingen over de prijs",
    tekst: "Je klant heeft via jouw website al inzicht in de kosten, waardoor de prijs tijdens het gesprek niet meer als een verrassing komt.",
  },
];

const STAPPEN = [
  {
    icoon: ListChecks,
    anker: "onderdelen",
    titel: "Kies je werkzaamheden",
    tekst: "Selecteer de werkzaamheden die jouw bedrijf uitvoert, zoals het plaatsen van schuttingen, bestrating, graszoden of vlonders. Kostenplan stelt direct een werkende rekentool met voorbeeldprijzen voor je samen.",
    noot: null,
  },
  {
    icoon: Euro,
    anker: "prijzen-instellen",
    titel: "Bepaal je eigen tarieven",
    tekst: "Vul je eigen materiaalprijzen, uurloon en tarieven per dagdeel in. Voorbeeldprijzen blijven gemarkeerd totdat je ze hebt aangepast.",
    noot: null,
  },
  {
    icoon: Palette,
    anker: "huisstijl",
    titel: "Personaliseer je rekentool",
    tekst: "Vul je websiteadres in en Kostenplan haalt automatisch je logo en hoofdkleur op. Zo geef je de rekentool de vertrouwde uitstraling van jouw bedrijf.",
    noot: "Beschikbaar met Plus en Pro.",
  },
  {
    icoon: Globe,
    anker: "website-plaatsen",
    titel: "Zet de rekentool op je website",
    tekst: `Integreer de rekentool eenvoudig op je website of deel deze via een link. Geschikt voor onder andere ${WEBSITEBOUWERS.slice(0, -1).join(", ")} en ${WEBSITEBOUWERS.at(-1)}.`,
    noot: "Een link delen kan met Plus en Pro, integreren met Pro.",
  },
];

export const HOME_H1 = "Laat klanten zelf hun prijs berekenen";

// De volledige inhoud van de homepage. Alleen de kop (h1) is per pagina instelbaar: de pagina's onder /rekentool, /voor/hoveniers enzovoort
// tonen precies deze inhoud, zodat de hele site hetzelfde oogt. Zie ook app/components/landing-v2/pagina.tsx.
export function HomepageInhoud({ h1 = HOME_H1 }: { h1?: string }) {
  return (
    <main id="main-content" className="flex-1">
        {/* HERO */}
        <div className="v2-hero-bg">
          <section aria-labelledby="h-hero" className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
              <div className="flex flex-col items-start">
                <p className="v2-eyebrow v2-in" style={{ ["--d" as string]: 0 }}>De rekentool voor vakspecialisten</p>
                <h1 id="h-hero" className="mt-3 text-[2.5rem] leading-[1.06] sm:text-6xl lg:text-5xl">
                  {h1}
                </h1>
                <div className="v2-in mt-6 flex max-w-xl flex-col gap-3 text-[15px] leading-relaxed v2-ink2 sm:text-base" style={{ ["--d" as string]: 140 }}>
                  <p>Kostenplan is een online rekentool voor vakspecialisten. Klanten berekenen op jouw website zelf de kosten van bijvoorbeeld een schutting, terras of gazon.</p>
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
                <p className="mt-3 text-center text-sm v2-ink2">Voorbeeld met een fictief bedrijf en voorbeeldprijzen.</p>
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
              Laat klanten zelf de kosten van hun project berekenen op jouw website. Minder rekenwerk, minder telefoontjes en vooraf duidelijkheid over de prijs.{" "}
              <Link href="/features/prijsindicatie-tool" className="v2-link">
                Ontdek hoe het werkt.
              </Link>
            </p>
          </div>
        </section>

        {/* ZO WERKT HET: een echte volgorde, dus een verticale lijn */}
        <section id="zo-werkt-het" aria-labelledby="h-zo" className="v2-soft">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="h-zo" className="text-4xl leading-[1.05] sm:text-5xl">
                In vier eenvoudige stappen jouw eigen rekentool online
              </h2>
              <p className="mt-5 max-w-md text-lg v2-ink2">Geen technische kennis nodig. Stel eenvoudig je eigen rekentool samen, volledig afgestemd op jouw bedrijf.</p>
              <div className="mt-8 w-full sm:w-auto">
                <V2Cta href="/probeer" bron="stappen" className="w-full sm:w-auto">
                  Probeer het gratis
                </V2Cta>
              </div>
            </div>
            <ol className="v2-lijn-v flex flex-col gap-10">
              {STAPPEN.map((s, i) => (
                <li key={s.titel} id={s.anker} style={{ ["--i" as string]: i }} className="v2-onthul relative z-10 flex gap-6">
                  <span className="v2-chip v2-chip-solid relative">
                    <s.icoon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div className="pt-1.5">
                    <h3 className="text-xl">{s.titel}</h3>
                    <p className="mt-2 max-w-xl text-base leading-relaxed v2-ink2">{s.tekst}</p>
                    {s.noot && <p className="mt-2 text-sm italic v2-ink2">{s.noot}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* EDITOR: hoe makkelijk het is, en hoeveel vrijheid de hovenier heeft */}
        <section id="editor" aria-labelledby="h-editor" className="border-t v2-bd">
          <div className="mx-auto grid max-w-6xl gap-x-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_auto] lg:content-center lg:py-16">
            <div className="lg:self-end">
              <h2 id="h-editor" className="max-w-2xl text-4xl leading-[1.05] sm:text-5xl">
                Eenvoudig ingesteld, volledig van jou
              </h2>
              <p className="mt-6 max-w-2xl text-lg v2-ink2">Stel je eigen rekentool samen en zie direct hoe deze eruitziet voor jouw klant. Van tarieven tot uitstraling: jij bepaalt.</p>
            </div>

            <div
              className="v2-ed v2-onthul mt-14 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center"
            >
              <div>
                <div className="ed-mon">
                  <div className="ed-mon-body">
                    <Image src="/landing/editor-desktop.webp" alt="De editor van Kostenplan op een computerscherm: links de rekentool zoals je klant die ziet, rechts de instellingen van het onderdeel Bestrating en terras met materialen, prijzen, werktempo en vaste kosten" width={1920} height={1110} unoptimized sizes="(min-width: 1024px) 700px, 100vw" />
                  </div>
                  <div className="ed-neck" />
                  <div className="ed-base" />
                </div>
                <div className="ed-phone">
                  <span className="ed-notch" />
                  <div className="ed-screen">
                    <Image src="/landing/editor-mobiel.webp" alt="Dezelfde editor op een telefoon: de instellingen van het onderdeel Bestrating en terras onder elkaar" width={780} height={1688} unoptimized sizes="(min-width: 1024px) 200px, 36vw" />
                  </div>
                </div>
              </div>
            </div>

            <ul className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:grid-cols-1 lg:gap-5 lg:self-start">
              {VRIJHEID.map((v, i) => (
                <li key={v.titel} style={{ ["--i" as string]: i }} className="v2-onthul border-t v2-bd pt-5 lg:grid lg:grid-cols-[1.5rem_1fr] lg:gap-x-4 lg:pt-4">
                  <span className="flex items-center gap-3 text-(--v2-accent) lg:row-span-2 lg:items-start lg:pt-0.5">
                    <v.icoon aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-4 text-xl lg:mt-0">{v.titel}</h3>
                  <p className="mt-2 text-base leading-relaxed v2-ink2 lg:mt-1">{v.tekst}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* KLANT EN AANVRAAG */}
        <section id="aanvragen" aria-labelledby="h-klant" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <h2 id="h-klant" className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl">
            Jouw rekentool werkt door, ook buiten werktijd.
          </h2>
          <div className="mt-8 flex max-w-2xl flex-col gap-5 text-lg v2-ink2">
            <p>Je klant berekent eenvoudig zelf de kosten van zijn project op jouw website en verstuurt direct een aanvraag, ook ’s avonds en in het weekend. Zo bespaar jij tijd op rekenwerk en klantcontact.</p>
            <p>Je ontvangt een complete aanvraag met de afmetingen, materiaalkeuzes, prijsindicatie en klantgegevens. Je hoeft de conceptofferte alleen nog te controleren, eventueel aan te passen en te versturen. Na akkoord zet je een offerte eenvoudig om in een factuur, allemaal binnen Kostenplan.</p>
            <p>
              <Link href="/online-offerte-maken" className="v2-link">
                Ontdek hoe je eenvoudig online offertes maakt.
              </Link>
            </p>
            <p className="text-sm">Aanvragen, offertes en facturen zijn onderdeel van Plus en Pro.</p>
          </div>

          <ol className="v2-lijn-h mt-14 grid gap-8 md:grid-cols-3 md:gap-8" aria-label="Van prijs naar offerte">
            {FLOW.map((f, i) => (
              <li key={f.titel} style={{ ["--i" as string]: i }} className="v2-onthul relative z-10 flex items-start gap-4 md:flex-col md:gap-0">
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
              Kies het pakket dat bij jouw bedrijf past
            </h2>
            <V2Prijzen />
            <V2Vergelijking />
          </div>
        </section>

        {/* VRAGEN */}
        <section id="vragen" aria-labelledby="h-vragen" className="v2-soft">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 id="h-vragen" className="mb-10 text-4xl leading-[1.05] sm:text-5xl">
              Vragen van vakspecialisten
            </h2>
            <V2Vragen />
          </div>
        </section>

        {/* AFSLUITER */}
        <section aria-labelledby="h-afsluiter" className="px-3 py-3 sm:px-6 sm:py-6">
          <div className="v2-onthul v2-lit on-deep mx-auto grid max-w-6xl grid-cols-1 gap-10 rounded-[1.75rem] px-5 py-14 sm:rounded-[2.25rem] sm:px-12 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-16">
            <div>
              <h2 id="h-afsluiter" className="text-4xl leading-[1.05] text-white sm:text-5xl">
                Bouw je rekentool vanavond nog.
              </h2>
              <p className="mt-4 max-w-xl text-lg text-[#dbe8c0]">Vul je website in en je ziet je rekentool met je eigen logo en kleuren. Gratis, zonder account.</p>
            </div>
            <div>
              <V2WebsiteInvoer bron="afsluiter" />
            </div>
          </div>
        </section>

        {/* Uitleg over Google-gegevens (vereist voor de Google OAuth-verificatie van "Inloggen met Google") */}
        <V2GoogleUitleg />
      </main>
  );
}
