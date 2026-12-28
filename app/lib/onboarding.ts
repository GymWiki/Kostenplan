// "Aan de slag"-checklist op het dashboard. Vijf stappen, bijna allemaal live afgeleid van bestaande data (nooit apart bijgehouden),
// zodat ze vanzelf afvinken bij echte acties. Alleen "uitproberen" heeft geen eigen spoor in de data en staat per gebruiker opgeslagen.
export type OnboardingStap = {
  key: "rekentool" | "onderdeel" | "uiterlijk" | "uitproberen" | "website";
  titel: string;
  beschrijving: string;
  href: string;
  voltooid: boolean;
};

export function bouwOnboardingStappen({
  heeftRekentool,
  heeftOnderdeel,
  heeftUiterlijk,
  heeftUitgeprobeerd,
  heeftGepubliceerdeTool,
  eersteToolHref,
}: {
  heeftRekentool: boolean;
  heeftOnderdeel: boolean;
  heeftUiterlijk: boolean;
  heeftUitgeprobeerd: boolean;
  heeftGepubliceerdeTool: boolean;
  // De eerste (of enige) rekentool, of het overzicht als die er nog niet is.
  eersteToolHref: string;
}): OnboardingStap[] {
  const zonderTool = !heeftRekentool;
  return [
    { key: "rekentool", titel: "Maak je rekentool", beschrijving: "Kies een sjabloon of begin leeg.", href: "/dashboard/tools?nieuw=1", voltooid: heeftRekentool },
    { key: "onderdeel", titel: "Voeg een onderdeel toe", beschrijving: "Bijvoorbeeld een schutting of bestrating, met je eigen prijs.", href: zonderTool ? "/dashboard/tools?nieuw=1" : `${eersteToolHref}?paneel=toevoegen`, voltooid: heeftOnderdeel },
    { key: "uiterlijk", titel: "Stel het uiterlijk in", beschrijving: "Je logo en kleuren, zodat het bij je bedrijf past.", href: zonderTool ? "/dashboard/tools?nieuw=1" : `${eersteToolHref}?paneel=uiterlijk`, voltooid: heeftUiterlijk },
    { key: "uitproberen", titel: "Probeer je rekentool uit", beschrijving: "Zo ziet je klant het. Er wordt niets verstuurd.", href: zonderTool ? "/dashboard/tools?nieuw=1" : `${eersteToolHref}?modus=uitproberen`, voltooid: heeftUitgeprobeerd },
    { key: "website", titel: "Zet hem op je website", beschrijving: "Kopieer de code of de link en je bent live.", href: zonderTool ? "/dashboard/tools?nieuw=1" : `${eersteToolHref}?paneel=website`, voltooid: heeftGepubliceerdeTool },
  ];
}
