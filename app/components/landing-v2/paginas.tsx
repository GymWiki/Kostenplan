import { HOVENIER_PRESETS } from "@/app/lib/presets/hovenier";
import { PAKKETTEN, VERGELIJKING, eur } from "@/app/lib/landing/feiten";
import type { PaginaInhoud, Beeld } from "@/app/components/landing-v2/pagina-sjabloon";

// Inhoud van de inhoudspagina's. Alles hier is gecontroleerd tegen het product (schermen en instellingen) en tegen
// app/lib/subscription.ts en app/lib/landing/feiten.ts. Bedragen in de schermen komen uit de voorbeeldprijzen van de
// presets; de bedrijven in de beelden zijn fictief.

const img = (naam: string, alt: string, breedte: number, hoogte: number, extra: Partial<Beeld> = {}): Beeld => ({
  src: `/landing/pagina/${naam}.webp`,
  alt,
  breedte,
  hoogte,
  ...extra,
});

const PLUS = PAKKETTEN.find((p) => p.id === "PLUS")!;
const PRO = PAKKETTEN.find((p) => p.id === "PRO")!;
const rij = (label: string) => VERGELIJKING.find((r) => r.label === label)!.waarden;

const TOOL_GROENHOF = img(
  "tool-groenhof-ingevuld",
  "Rekentool van het fictieve bedrijf Groenhof Tuinen met een ingevuld terras van 6 bij 4 meter en een kostenraming van 1.871,87 euro inclusief btw",
  1600,
  2098,
  { hoog: true, bijschrift: "Voorbeeld met een fictief bedrijf en voorbeeldprijzen: 6 bij 4 meter bestrating." },
);

const METHODE: Record<string, string> = {
  "strekkende-meter": "Per strekkende meter",
  "lengte-breedte": "Klant vult lengte en breedte in",
  m2: "Per m²",
  m3: "Per m³",
  stuks: "Per stuk",
  bezoek: "Per bezoek",
};

export const PRIJS_CALCULATOR: PaginaInhoud = {
  eyebrow: "Prijs calculator",
  h1: "Laat klanten zelf een prijs berekenen",
  antwoord:
    "Een prijs calculator op je website laat een bezoeker zelf maten en materiaal invullen en toont direct een kostenraming, berekend met jouw prijzen. Je klant weet waar hij aan toe is voordat hij belt, en jij krijgt aanvragen waarbij de prijs geen verrassing meer is.",
  beeld: TOOL_GROENHOF,
  blokken: [
    {
      soort: "stappen",
      id: "h-stappen",
      titel: "Zo rekent je klant",
      intro: "Geen formulier met een offerte-belofte, maar een prijs die je klant zelf ziet ontstaan.",
      stappen: [
        { titel: "Postcode en huisnummer", tekst: "De klant begint met zijn adres. Zo weet je meteen of de klus in je werkgebied ligt." },
        { titel: "Onderdelen en maten", tekst: "De klant kiest een onderdeel, zoals bestrating, en vult lengte en breedte in." },
        { titel: "Materiaal kiezen", tekst: "Per onderdeel kiest de klant uit jouw materialen, met jouw prijs per m² of meter." },
        { titel: "Kostenraming", tekst: "De klant ziet arbeid, materiaal, voorrijkosten en btw, en het totaal inclusief btw." },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-voorbeeld",
      titel: "Een rekenvoorbeeld",
      tekst: [
        "Een klant wil een terras van 6 bij 4 meter met betontegels 60x60. Met de voorbeeldprijzen uit Kostenplan komt de raming zo uit: arbeid € 432,00, materiaal € 1.080,00 (24 m² à € 45,00) en voorrijkosten € 35,00.",
        "Dat is € 1.547,00 exclusief en € 1.871,87 inclusief 21% btw. Die prijzen zijn voorbeelden; jij zet er je eigen tarieven en materiaalprijzen in.",
      ],
      beeld: img("ed-prijzen", "Het paneel Prijzen in de editor met tarieven, voorrijkosten, vanaf-prijs en btw-instellingen", 1600, 1000, {
        bijschrift: "Je stelt tarieven, voorrijkosten en btw één keer in.",
      }),
    },
    {
      soort: "kaarten",
      id: "h-instellen",
      titel: "Wat je zelf bepaalt",
      intro: "De klant ziet alleen wat jij laat zien.",
      kaarten: [
        { titel: "Tarieven en prijzen", tekst: "Je tarief per dagdeel (of per uur of per dag), voorrijkosten, transport en materiaalprijzen. Je kunt ook kiezen om een vanaf-prijs te tonen." },
        { titel: "Werkgebied en minimum", tekst: "Klussen buiten je werkgebied of onder je minimumbedrag herken je meteen, voordat ze je tijd kosten." },
        { titel: "Wat de klant ziet", tekst: "Kies of materiaal, arbeid, voorrijkosten en transport als aparte regels in de prijs staan. Verborgen regels tellen wel mee in het totaal." },
        { titel: "Prijs na contactgegevens", tekst: "Wil je de prijs pas tonen nadat de klant zijn gegevens heeft ingevuld, dan zet je dat aan." },
        { titel: "Tekst op de knop", tekst: "Pas de tekst op de knop aan en zet een toelichting onder de prijs, bijvoorbeeld dat het een indicatie is." },
        { titel: "Je eigen huisstijl", tekst: `Logo, kleuren en lettertype zoals je website, vanaf Plus (${eur(PLUS.maand)} per maand).` },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-resultaat",
      titel: "Wat je zelf instelt bij het resultaat",
      tekst: ["In het paneel Resultaat kies je welke regels de klant ziet, wat er op de knop staat en welke toelichting onder de prijs komt."],
      punten: ["Materiaal, arbeid, voorrijkosten en transport apart tonen of verbergen", "Eigen tekst op de knop", "Toelichting onder de prijs"],
      beeld: img("ed-resultaat", "Het paneel Resultaat in de editor met schakelaars voor de regels in de prijs en velden voor knoptekst en toelichting", 1600, 1000),
      omgekeerd: true,
    },
  ],
  faqs: [
    { vraag: "Is de prijs die de klant ziet bindend?", antwoord: "Nee. De rekentool geeft een indicatie; dat staat ook onder de berekening. Jij maakt daarna een offerte, op basis van de aanvraag, en bepaalt de definitieve prijs." },
    { vraag: "Welke prijzen gebruikt de rekentool?", antwoord: "Alleen die van jou. Je stelt je tarieven, voorrijkosten, btw en materiaalprijzen zelf in; de rekentool rekent met jouw getallen en nooit met die van een ander." },
    { vraag: "Kan ik een minimumbedrag of werkgebied instellen?", antwoord: "Ja. De klant vult zijn postcode en huisnummer in. Een aanvraag buiten je werkgebied of onder je minimum komt als zodanig gemarkeerd binnen, zodat je dat meteen ziet." },
    { vraag: "Kan ik het gratis proberen?", antwoord: "Ja. Op de proefpagina bouw je zonder account een voorbeeld. In Gratis ontwerp je je eigen rekentool met maximaal 10 onderdelen en bekijk je hem als voorbeeld; je rekentool op je website, aanvragen ontvangen en je eigen huisstijl zijn er vanaf Plus." },
  ],
  slot: { titel: "Bouw je eigen prijs calculator", tekst: "Kies je onderdelen, zet je prijzen erin en zie direct hoe je klant de rekentool ziet." },
  links: [
    { href: "/offerte-calculator", label: "Offerte calculator" },
    { href: "/voorbeelden-rekentools", label: "Voorbeelden van rekentools" },
    { href: "/rekentool-templates", label: "Rekentool templates" },
  ],
};

export const OFFERTE_CALCULATOR: PaginaInhoud = {
  eyebrow: "Offerte calculator",
  h1: "Een offerte calculator: rekenen én aanvragen in één stap",
  antwoord:
    "Een offerte calculator laat een klant zelf een prijs berekenen en meteen een offerte aanvragen. De aanvraag komt bij jou binnen met de gekozen onderdelen, maten en prijs, zodat je alleen nog een conceptofferte hoeft aan te passen en te versturen.",
  beeld: img("tool-aanvraag", "De rekentool van een klant met de knop Offerte aanvragen en het aanvraagformulier", 1600, 1440, {
    bijschrift: "De klant rekent zelf en vraagt de offerte aan met één knop.",
  }),
  blokken: [
    {
      soort: "tekst-beeld",
      id: "h-verschil",
      titel: "Het verschil met een offerteprogramma",
      tekst: [
        "Een offerteprogramma helpt jou een offerte op te stellen nadat je klant contact heeft opgenomen. Een offerte calculator begint eerder: de klant rekent zelf en jij krijgt een aanvraag waarin al staat wat hij wil.",
        "In Kostenplan loopt dat door. De aanvraag wordt een conceptofferte die je aanpast, als pdf bekijkt en vanuit het dashboard verstuurt.",
      ],
      beeld: img("leads-bord", "Het aanvragenbord in het dashboard met aanvragen in statuskolommen, de pijplijnwaarde en filters", 1600, 1000, {
        bijschrift: "Aanvragen op een bord, met fictieve voorbeeldklanten.",
      }),
    },
    {
      soort: "stappen",
      id: "h-flow",
      titel: "Van aanvraag naar offerte",
      stappen: [
        { titel: "Klant rekent", tekst: "Op jouw website vult de klant maten en materiaal in en ziet de kostenraming." },
        { titel: "Klant vraagt aan", tekst: "Met Offerte aanvragen verstuurt de klant zijn keuze en contactgegevens." },
        { titel: "Aanvraag staat klaar", tekst: "In je dashboard staat de aanvraag als lead, met de exacte keuze en de kostenopbouw." },
        { titel: "Jij stuurt de offerte", tekst: "Je past de conceptofferte aan, bekijkt de pdf en verstuurt hem naar je klant." },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-concept",
      titel: "Een conceptofferte die al klaarstaat",
      tekst: ["Wat de klant koos staat al in de offerte. Jij voegt toe wat jij weet: een stelpost, optionele regels, het btw-tarief van 9% of 21% en eventueel betaaltermijnen."],
      punten: ["Stelposten en optionele regels", "Btw 9% of 21%", "Betaaltermijnen", "Pdf om te bekijken en op te slaan"],
      beeld: img("offerte-editor", "De offerte-editor met conceptofferte, regels, btw en knoppen voor pdf en versturen", 1600, 1111),
      omgekeerd: true,
    },
    {
      soort: "tekst",
      id: "h-pakket",
      titel: "Vanaf welk pakket?",
      tekst: [
        `Je rekentool ontwerpen is gratis. Je rekentool delen via een link, aanvragen ontvangen en offertes versturen ontvangen en offertes versturen kan vanaf Plus (${eur(PLUS.maand)} per maand of ${eur(PLUS.jaar)} per jaar). Pro (${eur(PRO.maand)} per maand) voegt insluiten op je eigen website, onderhoud van je inventaris door Kostenplan en ondersteuning op dezelfde werkdag toe.`,
      ],
    },
  ],
  faqs: [
    { vraag: "Wat is een offerte calculator?", antwoord: "Een offerte calculator is een rekentool waarmee een klant zelf een prijsindicatie berekent en daarna een offerte aanvraagt. De aanvraag bevat de keuzes van de klant, zodat jij niet hoeft uit te vragen wat hij wil." },
    { vraag: "Maakt Kostenplan de offerte automatisch?", antwoord: "Kostenplan maakt van de aanvraag een conceptofferte. Jij controleert en past hem aan, bijvoorbeeld met een stelpost, en verstuurt hem zelf. Er gaat dus niets naar je klant zonder dat jij het gezien hebt." },
    { vraag: "Is een offerte calculator hetzelfde als offertesoftware?", antwoord: "Nee. Offertesoftware ondersteunt het opstellen van een offerte. Een offerte calculator zorgt dat de klant eerst zelf rekent en daarna een aanvraag stuurt. In Kostenplan zit beide in één dashboard." },
    { vraag: "Moet ik een pakket nemen om aanvragen te ontvangen?", antwoord: "Ja. Aanvragen, offertes en facturen zijn onderdeel van Plus en Pro. Bouwen en uitproberen kan gratis." },
  ],
  slot: { titel: "Laat aanvragen binnenkomen met een prijs erbij", tekst: "Bouw je rekentool en zet hem op je website. Een aanvraag komt als aanvraag in je dashboard." },
  links: [
    { href: "/online-offerte-maken", label: "Online een offerte maken" },
    { href: "/prijs-calculator", label: "Prijs calculator" },
    { href: "/kennisbank/hoe-werkt-een-offerte-calculator", label: "Hoe werkt een offerte calculator?" },
  ],
};

export const ONLINE_OFFERTE_MAKEN: PaginaInhoud = {
  eyebrow: "Online offerte maken",
  h1: "Van prijsberekening naar geaccepteerde offerte, zonder losse pdf’s",
  antwoord:
    "Online een offerte maken in Kostenplan betekent: je past de conceptofferte aan, verstuurt hem en je klant bekijkt hem op een eigen pagina. Daar geeft hij akkoord, vraagt hij een wijziging of wijst hij de offerte af. Na akkoord maak je er de factuur van.",
  beeld: img("offerte-klant", "De offertepagina van de klant met de offerte en de knoppen Akkoord geven, Vraag of wijziging en Offerte afwijzen", 1600, 1111, {
    bijschrift: "Wat je klant ziet, met een fictieve offerte.",
  }),
  blokken: [
    {
      soort: "tekst-beeld",
      id: "h-opstellen",
      titel: "Een offerte die al grotendeels klaar is",
      tekst: ["Een aanvraag uit je rekentool wordt een conceptofferte. Je ziet wat de klant koos en de kostenopbouw, en past aan wat nodig is voordat je hem verstuurt."],
      punten: ["Stelpost voor wat je nog moet beoordelen", "Optionele regels die de klant zelf kan kiezen", "Btw van 9% of 21%", "Betaaltermijnen", "Pdf om te bekijken en te bewaren"],
      beeld: img("offerte-editor", "De offerte-editor met conceptofferte, regels, btw en knoppen voor pdf en versturen", 1600, 1111),
    },
    {
      soort: "stappen",
      id: "h-klant",
      titel: "Wat je klant kan doen",
      intro: "Je klant krijgt een link en opent de offerte in de browser. Er is geen account nodig.",
      stappen: [
        { titel: "Bekijken", tekst: "De klant ziet de offerte met alle regels en kan hem als pdf bewaren." },
        { titel: "Akkoord geven", tekst: "Met één knop geeft de klant akkoord, eventueel met een handtekening." },
        { titel: "Vraag of wijziging", tekst: "Wil de klant iets anders, dan stuurt hij zijn vraag mee. Die komt bij jou binnen." },
        { titel: "Afwijzen", tekst: "De klant kan de offerte ook afwijzen. De status in je dashboard past mee." },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-opvolgen",
      titel: "Weten waar elke offerte staat",
      tekst: ["In je dashboard staat elke aanvraag op een bord, van nieuw tot akkoord. Je ziet de waarde van wat er openstaat en kunt een herinnering sturen aan klanten die nog niet hebben gereageerd."],
      beeld: img("leads-bord", "Het aanvragenbord met statuskolommen, de pijplijnwaarde en filters", 1600, 1000, { bijschrift: "Fictieve voorbeeldklanten." }),
      omgekeerd: true,
    },
    {
      soort: "tekst-beeld",
      id: "h-factuur",
      titel: "Na akkoord de factuur",
      tekst: ["Een geaccepteerde offerte kun je omzetten in een factuur. De klant opent die op een eigen pagina. Je ziet per factuur wat nog gefactureerd moet worden, wat openstaat en wat te laat is, en je exporteert voor je boekhouder."],
      beeld: img("facturen", "Het facturenoverzicht met te factureren, openstaand en te laat", 1600, 1000, { bijschrift: "Fictieve voorbeeldfacturen." }),
    },
  ],
  faqs: [
    { vraag: "Moet mijn klant een account maken om de offerte te bekijken?", antwoord: "Nee. De klant opent de offerte via een persoonlijke link die jij verstuurt. Daar kan hij de offerte bekijken, als pdf bewaren en akkoord geven, een vraag stellen of afwijzen." },
    { vraag: "Kan ik de offerte aanpassen voordat ik hem verstuur?", antwoord: "Ja. Je werkt eerst met een concept. Pas regels, stelposten en btw aan, bekijk de pdf en verstuur hem pas als je tevreden bent." },
    { vraag: "Welke btw-tarieven kan ik gebruiken?", antwoord: "9% en 21%. Je stelt het tarief in per offerte." },
    { vraag: "Vanaf welk pakket kan ik offertes versturen?", antwoord: `Offertes en aanvragen zijn onderdeel van Plus (${eur(PLUS.maand)} per maand) en Pro (${eur(PRO.maand)} per maand).` },
  ],
  slot: { titel: "Stuur je volgende offerte online", tekst: "Bouw je rekentool, ontvang de aanvraag en stuur een offerte die je klant met één klik accepteert." },
  links: [
    { href: "/offerte-calculator", label: "Offerte calculator" },
    { href: "/kennisbank/hoe-maak-je-een-offerte", label: "Hoe maak je een offerte?" },
    { href: "/kennisbank/wat-moet-er-in-een-offerte-staan", label: "Wat moet er in een offerte staan?" },
  ],
};

export const REKENTOOL: PaginaInhoud = {
  eyebrow: "Rekentool",
  h1: "Een rekentool voor je website, gebouwd voor hoveniers",
  antwoord:
    "Een rekentool is een onderdeel van je website waarmee een bezoeker zelf maten en materiaal invult en direct een prijsindicatie ziet. Met Kostenplan bouw je er in een paar minuten één met je eigen prijzen en huisstijl, zonder programmeren.",
  beeld: img("ed-onderdelen", "De editor van Kostenplan met de rekentool links en het paneel Onderdelen rechts", 1600, 1000, {
    bijschrift: "De editor, met een fictief bedrijf als voorbeeld.",
  }),
  blokken: [
    {
      soort: "stappen",
      id: "h-stappen",
      titel: "In vier stappen een rekentool",
      stappen: [
        { titel: "Kies je onderdelen", tekst: "Begin met voorbeelden zoals schutting, bestrating of graszoden, of voeg zelf een onderdeel toe." },
        { titel: "Zet je prijzen erin", tekst: "Pas materiaalprijzen, werktempo en tarieven aan naar de jouwe." },
        { titel: "Maak hem van jou", tekst: "Logo, kleuren en teksten zoals je website." },
        { titel: "Zet hem op je website", tekst: "Deel de link of sluit de rekentool in op je eigen pagina." },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-editor",
      titel: "Je bouwt zonder code",
      tekst: ["In de editor zie je links wat je klant ziet en pas je rechts de instellingen aan. Wat je wijzigt, zie je meteen terug."],
      punten: ["Onderdelen aan- en uitzetten en de volgorde bepalen", "Prijzen, tarieven en btw", "Werkgebied en minimumbedrag", "Logo, kleuren en lettertype"],
      beeld: img("ed-uiterlijk", "Het paneel Uiterlijk in de editor met logo, kleuren en lettertype", 1600, 1000),
      omgekeerd: true,
    },
    {
      soort: "tekst-beeld",
      id: "h-klant",
      titel: "Wat je klant ziet",
      tekst: ["Je klant vult in wat hij wil, ziet de kostenraming met het totaal inclusief btw en kan een offerte aanvragen of de berekening als pdf bewaren."],
      beeld: TOOL_GROENHOF,
    },
    {
      soort: "kaarten",
      id: "h-pakketten",
      titel: "Wat je per pakket krijgt",
      kaarten: [
        { titel: "Gratis", tekst: "Je eigen rekentool ontwerpen met maximaal 10 onderdelen en een voorbeeldweergave voor klanten." },
        { titel: "Plus", tekst: "Onbeperkt onderdelen, eigen huisstijl, rekentool via een link, aanvragen en offertes.", meta: `${eur(PLUS.maand)} per maand` },
        { titel: "Pro", tekst: "Alles van Plus, de rekentool direct insluiten op je website en wij houden je inventaris bij.", meta: `${eur(PRO.maand)} per maand` },
      ],
    },
  ],
  faqs: [
    { vraag: "Wat is een rekentool voor een website?", antwoord: "Een rekentool is een onderdeel van je website waarmee een bezoeker zelf invult wat hij wil en direct een prijsindicatie ziet, in plaats van te bellen of te mailen." },
    { vraag: "Heb ik programmeerkennis nodig?", antwoord: "Nee. Je kiest onderdelen, past prijzen aan en bepaalt het uiterlijk in de editor. Er is geen code voor nodig." },
    { vraag: "Hoe lang duurt het om een rekentool te bouwen?", antwoord: "Dat verschilt per bedrijf. De voorbeelden en voorbeeldprijzen zorgen dat je niet vanaf nul begint; je loopt ze na en past ze aan." },
    { vraag: "Kan ik hem op mijn eigen website zetten?", antwoord: "Ja, met een link in Plus en Pro, en met Pro ook ingesloten op je eigen pagina." },
  ],
  slot: { titel: "Bouw je eigen rekentool", tekst: "Begin gratis, zonder account, en bekijk hoe je klant hem ziet." },
  links: [
    { href: "/rekentool-templates", label: "Rekentool templates" },
    { href: "/rekentool-op-eigen-website", label: "Op je eigen website" },
    { href: "/voorbeelden-rekentools", label: "Voorbeelden" },
  ],
};

export const REKENTOOL_OP_EIGEN_WEBSITE: PaginaInhoud = {
  eyebrow: "Op je eigen website",
  h1: "Zo plaats je een rekentool op je eigen website",
  antwoord:
    "Je rekentool heeft altijd een eigen link, die je overal kunt delen. Met Pro sluit je hem ook in op je eigen pagina met een stukje code. Dat werkt op elke website waar je HTML kunt plaatsen, zoals WordPress, Wix, Squarespace en Jouwweb.",
  beeld: img("ed-website", "Het paneel Zet op mijn website in de editor met de statussen Gepubliceerd, Gepauzeerd en Concept", 1600, 1000, {
    bijschrift: "Je bepaalt zelf of je rekentool zichtbaar is.",
  }),
  blokken: [
    {
      soort: "kaarten",
      id: "h-twee",
      titel: "Twee manieren om hem te tonen",
      kaarten: [
        { titel: "Een link", tekst: "Elke rekentool heeft een eigen pagina. Zet hem achter een knop op je website, in je e-mailhandtekening of op social media.", meta: "Plus en Pro" },
        { titel: "Insluiten", tekst: "Met een stukje code sluit je de rekentool in op je eigen pagina. Hij staat dan midden op je pagina, in je eigen stijl.", meta: "Vanaf Pro" },
      ],
    },
    {
      soort: "tekst",
      id: "h-status",
      titel: "Jij bepaalt wanneer hij zichtbaar is",
      tekst: ["In het paneel Zet op mijn website kies je de status van je rekentool. Een gepauzeerde rekentool blijft bewaard maar is niet zichtbaar voor je klanten."],
      punten: ["Gepubliceerd: zichtbaar via de link en de ingesloten versie", "Gepauzeerd: niet zichtbaar, alles blijft bewaard", "Concept: nog in opbouw"],
    },
    {
      soort: "stappen",
      id: "h-plaatsen",
      titel: "Plaatsen op je website",
      stappen: [
        { titel: "Bouw en publiceer", tekst: "Zet je rekentool op Gepubliceerd." },
        { titel: "Kopieer de code", tekst: "Kostenplan geeft je de code om in te sluiten, of de link om te delen." },
        { titel: "Plak in je website", tekst: "Plaats de code in een HTML-blok (of insluitblok) van WordPress, Wix, Squarespace, Jouwweb of een andere website." },
        { titel: "Test", tekst: "Bekijk de pagina op een computer en op een telefoon en probeer een voorbeeldberekening." },
      ],
    },
  ],
  faqs: [
    { vraag: "Werkt het op WordPress, Wix of Squarespace?", antwoord: "Ja. Insluiten werkt op elke website waarop je een stukje HTML kunt plaatsen. In Kostenplan staat een korte uitleg voor WordPress, Wix, Squarespace en Jouwweb." },
    { vraag: "Is insluiten ook mogelijk in Plus?", antwoord: "Nee, insluiten is onderdeel van Pro. In Plus deel je de link naar je rekentool, bijvoorbeeld achter een knop op je website." },
    { vraag: "Ik beheer mijn website niet zelf. Wat nu?", antwoord: "Geef de code door aan degene die je website beheert, of gebruik voorlopig alleen de link, bijvoorbeeld als knop in je menu." },
    { vraag: "Kan ik mijn rekentool tijdelijk uitzetten?", antwoord: "Ja. Zet hem op Gepauzeerd. Hij is dan niet meer zichtbaar voor klanten, en je instellingen blijven bewaard." },
  ],
  slot: { titel: "Zet je rekentool online", tekst: "Bouw hem, publiceer hem en deel de link of sluit hem in." },
  links: [
    { href: "/kennisbank/rekentool-op-eigen-website-zetten", label: "Stap voor stap in de kennisbank" },
    { href: "/rekentool", label: "Over de rekentool" },
    { href: "/#prijzen", label: "Prijzen" },
  ],
};

export const REKENTOOL_TEMPLATES: PaginaInhoud = {
  eyebrow: "Rekentool templates",
  h1: "Rekentool templates voor vakbedrijven",
  antwoord: `Kostenplan heeft ${HOVENIER_PRESETS.length} kant-en-klare onderdelen voor hoveniers, zoals schutting, bestrating en graszoden. Je start met voorbeeldprijzen en past ze aan naar je eigen prijzen en werktempo.`,
  beeld: img("ed-onderdelen", "Het paneel Onderdelen in de editor met voorbeeldonderdelen als bestrating, schutting en graszoden", 1600, 1000, {
    bijschrift: "Onderdelen met het label voorbeeld.",
  }),
  blokken: [
    {
      soort: "kaarten",
      id: "h-onderdelen",
      titel: "De onderdelen",
      intro: "Alle bedragen zijn voorbeelden. In Kostenplan staat bij elk onderdeel het label voorbeeld, tot je je eigen prijzen invult.",
      kaarten: HOVENIER_PRESETS.map((p) => ({
        titel: p.naam,
        tekst: `${p.uitleg} Materialen: ${p.materialen.map((m) => m.naam).join(", ")}.`,
        meta: METHODE[p.rekenmethode] ?? p.eenheid,
      })),
    },
    {
      soort: "tekst-beeld",
      id: "h-aanpassen",
      titel: "Van voorbeeld naar jouw prijzen",
      tekst: ["Per onderdeel stel je materiaalprijzen en werktempo in, zoals het aantal meter schutting dat je per dagdeel plaatst. Je zet onderdelen aan of uit en bepaalt de volgorde."],
      beeld: img("ed-prijzen", "Het paneel Prijzen in de editor", 1600, 1000),
      omgekeerd: true,
    },
    {
      soort: "tekst",
      id: "h-eigen",
      titel: "Past je werk er niet bij?",
      tekst: ["Met Onderdeel toevoegen maak je zelf een onderdeel met eigen vragen en prijzen."],
    },
  ],
  faqs: [
    { vraag: "Zijn de prijzen in de templates echt?", antwoord: "Nee. Het zijn voorbeeldprijzen om mee te beginnen; ze staan in Kostenplan met het label voorbeeld. Je past ze aan naar je eigen prijzen." },
    { vraag: "Kan ik onderdelen toevoegen die er niet bij staan?", antwoord: "Ja. Je maakt zelf een onderdeel met eigen vragen en prijzen." },
    { vraag: "Hoeveel onderdelen kan ik gebruiken?", antwoord: `In Gratis tot ${rij("Aantal onderdelen")[0].replace("Tot ", "")}, in Plus en Pro onbeperkt.` },
  ],
  slot: { titel: "Begin met een template", tekst: "Kies je onderdelen en zie hoe je klant de rekentool ziet." },
  links: [
    { href: "/rekentool", label: "Over de rekentool" },
    { href: "/voorbeelden-rekentools", label: "Voorbeelden van rekentools" },
    { href: "/voor/hoveniers", label: "Voor hoveniers" },
  ],
};

export const VOORBEELDEN_REKENTOOLS: PaginaInhoud = {
  eyebrow: "Voorbeelden",
  h1: "Voorbeelden van rekentools voor websites",
  antwoord:
    "Dit zijn drie voorbeelden van dezelfde rekentool in een andere huisstijl: Groenhof Tuinen, Eikenhoek Hoveniers en Ter Linden Tuinwerken. De bedrijven zijn fictief en de prijzen voorbeeldprijzen. Je kunt ze zelf proberen.",
  beeld: img("tool-eikenhoek-ingevuld", "Rekentool van het fictieve bedrijf Eikenhoek Hoveniers in bruine huisstijl met een ingevulde berekening", 1600, 2098, { hoog: true }),
  blokken: [
    {
      soort: "kaarten",
      id: "h-demos",
      titel: "Probeer ze zelf",
      kaarten: [
        { titel: "Groenhof Tuinen", tekst: "Groen, modern lettertype. Een terras van 5 bij 4 meter is al ingevuld.", href: "/demo/rekentool/groenhof" },
        { titel: "Eikenhoek Hoveniers", tekst: "Warm bruin met een klassiek lettertype.", href: "/demo/rekentool/eikenhoek" },
        { titel: "Ter Linden Tuinwerken", tekst: "Blauw met een vriendelijk lettertype.", href: "/demo/rekentool/terlinden" },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-groenhof",
      titel: "Zelfde rekentool, eigen uiterlijk",
      tekst: ["Alle drie rekenen ze hetzelfde: de klant vult maten in, kiest materiaal en ziet de kostenraming. Alleen logo, kleur en lettertype verschillen. Eigen huisstijl is onderdeel van Plus en Pro."],
      beeld: img("tool-terlinden-ingevuld", "Rekentool van het fictieve bedrijf Ter Linden Tuinwerken in blauwe huisstijl", 1600, 2098, { hoog: true }),
      omgekeerd: true,
    },
    {
      soort: "tekst-beeld",
      id: "h-stijl",
      titel: "Zo stel je het uiterlijk in",
      tekst: ["Vul je website in en Kostenplan haalt je logo en hoofdkleur op. Lukt dat niet, dan voeg je zelf je logo toe. Daarna kies je achtergrondkleur en lettertype."],
      beeld: img("ed-uiterlijk", "Het paneel Uiterlijk met logo, kleuren en lettertype", 1600, 1000),
    },
  ],
  faqs: [
    { vraag: "Zijn dit echte bedrijven?", antwoord: "Nee. Groenhof Tuinen, Eikenhoek Hoveniers en Ter Linden Tuinwerken zijn fictieve voorbeelden, met voorbeeldprijzen." },
    { vraag: "Kan ik mijn eigen rekentool er zo uit laten zien?", antwoord: "Ja. Met Plus en Pro stel je logo, kleuren en lettertype in. In Gratis ziet de rekentool er standaard uit, met Powered by Kostenplan." },
    { vraag: "Kan ik een demo aanvragen?", antwoord: "Je kunt de rekentool zelf proberen zonder account op de proefpagina." },
  ],
  slot: { titel: "Maak er een in jouw huisstijl", tekst: "Vul je website in en zie je rekentool met je eigen logo en kleuren." },
  links: [
    { href: "/rekentool-templates", label: "Rekentool templates" },
    { href: "/rekentool", label: "Over de rekentool" },
    { href: "/voor/hoveniers", label: "Voor hoveniers" },
  ],
};

export const VOOR_HOVENIERS: PaginaInhoud = {
  eyebrow: "Voor hoveniers",
  h1: "Rekentool, aanvragen en offertes voor hoveniers",
  antwoord:
    "Kostenplan is gemaakt voor hoveniers. Je klant rekent op je website zelf een prijs uit voor bijvoorbeeld een schutting, terras of gazon. Jij ontvangt de aanvraag, stuurt de offerte en maakt de factuur, in één dashboard.",
  beeld: img("dashboard", "Het dashboard van een hovenier met een overzicht van rekentools en aanvragen", 1600, 1000, { bijschrift: "Dashboard met fictieve voorbeeldgegevens." }),
  blokken: [
    {
      soort: "kaarten",
      id: "h-probleem",
      titel: "Minder uitzoekwerk",
      kaarten: [
        { titel: "Minder oriënterende telefoontjes", tekst: "Je klant ziet de prijs al voordat hij belt. Een garantie op aantallen geven we niet, het scheelt wel uitzoekwerk." },
        { titel: "Aanvragen met alle gegevens", tekst: "Maten, materiaal en prijs staan in de aanvraag. Je hoeft niet meer terug te bellen om te vragen wat de klant wil." },
        { titel: "Jouw prijzen, jouw werkgebied", tekst: "De rekentool rekent met je eigen tarieven en herkent klussen buiten je werkgebied of onder je minimum." },
      ],
    },
    {
      soort: "tekst-beeld",
      id: "h-leads",
      titel: "Alle aanvragen op één bord",
      tekst: ["Aanvragen komen binnen op een bord met statuskolommen. Je ziet de pijplijnwaarde en de conversie, filtert, en neemt contact op via e-mail of WhatsApp."],
      beeld: img("leads-bord", "Het aanvragenbord met statuskolommen, pijplijnwaarde en conversie", 1600, 1000, { bijschrift: "Fictieve voorbeeldklanten." }),
      omgekeerd: true,
    },
    {
      soort: "tekst-beeld",
      id: "h-offerte",
      titel: "Van aanvraag naar offerte en factuur",
      tekst: ["Een aanvraag wordt een conceptofferte. Na akkoord van je klant maak je de factuur en houd je bij wat openstaat."],
      beeld: img("offerte-editor", "De offerte-editor", 1600, 1111),
    },
    {
      soort: "kaarten",
      id: "h-onderdelen",
      titel: "Onderdelen voor hoveniers",
      intro: "Je begint met voorbeelden en past ze aan.",
      kaarten: HOVENIER_PRESETS.slice(0, 6).map((p) => ({ titel: p.naam, tekst: p.uitleg })),
    },
  ],
  faqs: [
    { vraag: "Voor welke hoveniers is Kostenplan?", antwoord: "Voor hoveniers die klanten een prijs willen laten zien voordat ze bellen, bijvoorbeeld voor tuinaanleg, schutting, bestrating en gazon." },
    { vraag: "Wat kost het?", antwoord: `Starten is gratis. Plus kost ${eur(PLUS.maand)} per maand en Pro ${eur(PRO.maand)} per maand. Een maandabonnement zeg je op met één maand opzegtermijn, een jaarabonnement tegen het einde van de 12 maanden.` },
    { vraag: "Kan ik mijn eigen prijzen gebruiken?", antwoord: "Ja. De voorbeeldprijzen zijn alleen een begin. Je past ze aan naar je eigen tarieven en materiaalprijzen." },
  ],
  slot: { titel: "Laat je klant zelf rekenen", tekst: "Bouw je rekentool gratis en zet hem op je website." },
  links: [
    { href: "/rekentool", label: "Over de rekentool" },
    { href: "/voorbeelden-rekentools", label: "Voorbeelden" },
    { href: "/rekentool-templates", label: "Rekentool templates" },
  ],
};
