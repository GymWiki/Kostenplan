import { PLAN_LIMITS, PRIJZEN } from "@/app/lib/subscription";

// Eén bron voor alle feiten op de landingspagina, het JSON-LD en /llms.txt, zodat
// ze nooit uit elkaar lopen. Prijzen en limieten komen uit de code die ook de
// betaling en de rechten bepaalt (app/lib/subscription.ts).

export const SITE_URL = "https://www.kostenplan.nl";

export const DEFINITIE =
  "Kostenplan is een online rekentool voor vakspecialisten in Nederland waarmee klanten op de website van het bedrijf zelf de prijs van bijvoorbeeld een schutting, terras of gazon berekenen en een aanvraag versturen.";

export const KOPREGEL = "Je klant weet de prijs al voordat hij belt.";

// Zichtbaar bij prijzen en vragen; bij elke inhoudelijke wijziging bijwerken.
export const LAATST_BIJGEWERKT = { iso: "2026-10-10", tekst: "10 oktober 2026" };

export const BEDRIJF = {
  naam: "GymWiki",
  handelsnaam: "Kostenplan",
  kvk: "97351911",
  btw: "NL005266843B58",
  plaats: "Zwolle",
  land: "NL",
  email: "info@kostenplan.nl",
};

export const eur = (n: number) => `€\u00a0${n.toLocaleString("nl-NL")}`;

export type Kenmerk = { tekst: string; inbegrepen: boolean };

// Pakketkaarten en vergelijking op de site. Prijzen komen uit subscription.ts; de pakketinhoud (wat er wel en niet bij zit)
// staat hier, zodat kaarten, tabel, vragen en llms.txt dezelfde indeling tonen.
export const PAKKETTEN: {
  id: "GRATIS" | "PLUS" | "PRO";
  naam: string;
  maand: number;
  jaar: number;
  kort: string;
  kenmerken: Kenmerk[];
}[] = [
  {
    id: "GRATIS",
    naam: "Gratis",
    maand: 0,
    jaar: 0,
    kort: "Ontdek Kostenplan en ontwerp vrijblijvend je eigen rekentool.",
    kenmerken: [
      { tekst: "Eigen rekentool ontwerpen", inbegrepen: true },
      { tekst: `Maximaal ${PLAN_LIMITS.GRATIS.maxProductsPerCompany} onderdelen`, inbegrepen: true },
      { tekst: "Eigen prijzen en tarieven instellen", inbegrepen: true },
      { tekst: "Voorbeeldweergave voor klanten", inbegrepen: true },
      { tekst: "Geen eigen logo en huisstijl", inbegrepen: false },
      { tekst: "Geen publicatie op je website", inbegrepen: false },
      { tekst: "Geen aanvragen, offertes en facturen", inbegrepen: false },
      { tekst: "Geen persoonlijke ondersteuning", inbegrepen: false },
    ],
  },
  {
    id: "PLUS",
    naam: "Plus",
    maand: PRIJZEN.PLUS.MAANDELIJKS,
    jaar: PRIJZEN.PLUS.JAARLIJKS,
    kort: "Ontvang aanvragen en beheer zelfstandig jouw eigen rekentool.",
    kenmerken: [
      { tekst: "Rekentool op je website via een link", inbegrepen: true },
      { tekst: "Onbeperkt onderdelen toevoegen", inbegrepen: true },
      { tekst: "Eigen logo en huisstijl", inbegrepen: true },
      { tekst: "Klantaanvragen ontvangen", inbegrepen: true },
      { tekst: "Offertes en facturen maken", inbegrepen: true },
      { tekst: "Zelf je inventaris beheren", inbegrepen: true },
      { tekst: "Persoonlijke ondersteuning binnen 3 werkdagen", inbegrepen: true },
    ],
  },
  {
    id: "PRO",
    naam: "Pro",
    maand: PRIJZEN.PRO.MAANDELIJKS,
    jaar: PRIJZEN.PRO.JAARLIJKS,
    kort: "Haal alles uit Kostenplan met volledige integratie, ondersteuning en onderhoud.",
    kenmerken: [
      { tekst: "Alles van Plus", inbegrepen: true },
      { tekst: "Rekentool direct insluiten op je website", inbegrepen: true },
      { tekst: "Wij houden je inventaris voor je bij", inbegrepen: true },
      { tekst: "Persoonlijke ondersteuning op dezelfde werkdag", inbegrepen: true },
    ],
  },
];

// Voordeel van een jaarabonnement ten opzichte van 12 maandbetalingen, in euro's en procenten.
export function jaarVoordeel(p: { maand: number; jaar: number }) {
  const euro = p.maand * 12 - p.jaar;
  return euro > 0 ? { euro, procent: Math.round((euro / (p.maand * 12)) * 100) } : null;
}

// Rijen van de vergelijkingstabel (alleen wat de code echt afdwingt, of wat het pakket belooft).
export const VERGELIJKING: { label: string; waarden: [string, string, string] }[] = [
  {
    label: "Aantal onderdelen",
    waarden: [`Tot ${PLAN_LIMITS.GRATIS.maxProductsPerCompany}`, "Onbeperkt", "Onbeperkt"],
  },
  { label: "Eigen prijzen, werktempo en tarieven instellen", waarden: ["Ja", "Ja", "Ja"] },
  {
    label: "Eigen logo en huisstijl",
    waarden: [PLAN_LIMITS.GRATIS.customBranding ? "Ja" : "Nee", PLAN_LIMITS.PLUS.customBranding ? "Ja" : "Nee", PLAN_LIMITS.PRO.customBranding ? "Ja" : "Nee"],
  },
  { label: "Aanvragen, offertes en facturen", waarden: ["Nee", "Ja", "Ja"] },
  { label: "Rekentool op je website", waarden: ["Nee", "Via een link", "Link of insluiten"] },
  { label: "“Powered by Kostenplan” in de rekentool", waarden: ["Ja", "Nee", "Nee"] },
  { label: "Onderhoud van je inventaris", waarden: ["Zelf", "Zelf", "Door Kostenplan"] },
  { label: "Persoonlijke ondersteuning", waarden: ["Nee", "Binnen 3 werkdagen", "Dezelfde werkdag"] },
];

// Elk antwoord begint met een direct antwoord (40–60 woorden) en is zo
// letterlijk te citeren. Zie app/lib/landing/feiten.test.ts.
export const VRAGEN: { vraag: string; antwoord: string }[] = [
  {
    vraag: "Hoe maak ik sneller een offerte als hovenier?",
    antwoord:
      "Laat je klant de prijs eerst zelf berekenen. Je zet je materiaalprijzen, werktempo en dagdeeltarief één keer in Kostenplan en de rekentool rekent daarmee elke klus door. Een aanvraag komt binnen met m², materiaal en prijs; jij past een conceptofferte aan en verstuurt hem. Aanvragen, offertes en facturen zijn er vanaf Plus.",
  },
  {
    vraag: "Hoe voorkom ik prijsaanvragen van klanten die niets afnemen?",
    antwoord:
      "Toon de prijs vóórdat een klant contact opneemt. Wie op jouw website een prijs ziet en daarna toch een aanvraag stuurt, weet wat het ongeveer kost. Je krijgt daardoor minder oriënterende telefoontjes en meer aanvragen waarbij de prijs geen verrassing meer is. Een garantie op aantallen geven we niet; het scheelt wel uitzoekwerk.",
  },
  {
    vraag: "Kan ik een prijscalculator op mijn website zetten?",
    antwoord:
      "Ja. Je bouwt je rekentool in Kostenplan en zet hem op je website. Met Pro sluit je hem in je eigen pagina in met een stukje code. Met Plus deel je de link naar je rekentool, bijvoorbeeld achter een knop op je website of in een e-mail. In Gratis ontwerp je je rekentool en bekijk je hem als voorbeeld.",
  },
  {
    vraag: "Werkt het met WordPress, Wix of Squarespace?",
    antwoord:
      "Ja. Het insluiten werkt met elke website waarop je een stukje HTML kunt plaatsen. In Kostenplan staat een korte uitleg voor WordPress, Wix, Squarespace en Jouwweb, plus een algemene voor andere websites. Insluiten is onderdeel van Pro; een link naar je rekentool, onderdeel van Plus en Pro, werkt op elke website.",
  },
  {
    vraag: "Wat kost Kostenplan?",
    antwoord: `Starten is gratis. Plus kost ${eur(PRIJZEN.PLUS.MAANDELIJKS)} per maand (${eur(PRIJZEN.PLUS.JAARLIJKS)} per jaar) en Pro ${eur(PRIJZEN.PRO.MAANDELIJKS)} per maand (${eur(PRIJZEN.PRO.JAARLIJKS)} per jaar). Een maandabonnement zeg je op met één maand opzegtermijn, een jaarabonnement tegen het einde van de 12 maanden. Alle verschillen per pakket staan in de vergelijking bij de prijzen.`,
  },
  {
    vraag: "Moet ik verstand hebben van computers?",
    antwoord:
      "Nee. Je kiest je onderdelen uit een lijst met voorbeeldprijzen, past de prijzen aan naar de jouwe en klikt in je rekentool op wat je wilt wijzigen. Op de proefpagina bouw je een voorbeeld zonder account; een eerste rekentool staat in een paar minuten klaar.",
  },
  {
    vraag: "Haalt Kostenplan mijn logo en kleuren van mijn website?",
    antwoord:
      "Ja, als je je website invult haalt Kostenplan daar je logo en hoofdkleur vandaan, zodat de rekentool eruitziet als onderdeel van je bedrijf. Lukt dat niet, dan voeg je je logo zelf toe. Eigen logo en kleuren in een gepubliceerde rekentool zijn onderdeel van Plus en Pro.",
  },
];

export const WEBSITEBOUWERS = ["WordPress", "Wix", "Squarespace", "Jouwweb"];
