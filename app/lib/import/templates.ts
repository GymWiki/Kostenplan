import { HOVENIER_PRESETS } from "@/app/lib/presets";
import type { Methode } from "@/app/lib/werkzaamheid";

// De vaste branche-templates waar een bestand naartoe vertaald wordt. De standaardeenheid en rekenmethode komen uit de presets van de
// editor (één bron); wat daar niet in staat (overkapping) staat hier. Alles zonder passend template wordt "overig" en krijgt geen
// aannames.
export type ImportTemplate = {
  id: string;
  naam: string;
  methode: Methode;
  // Opgeslagen eenheid van het onderdeel: m1, m2 of stuks.
  eenheid: "m1" | "m2" | "stuks";
  // Naam van de keuzegroep (de klant kiest hier één materiaal/soort uit).
  keuzegroep: string;
  // Woorden die in een prijslijst op dit onderdeel wijzen (voor de herkenning).
  herkenning: string[];
};

const VAN_PRESET: Record<string, { keuzegroep: string; herkenning: string[]; id?: string }> = {
  schutting: { keuzegroep: "Soort schutting", herkenning: ["schutting", "scherm", "tuinscherm", "houten scherm", "betonschutting", "palen"] },
  bestrating: { keuzegroep: "Soort bestrating", herkenning: ["tegel", "klinker", "terras", "bestrating", "oprit", "pad", "straatwerk", "kei"] },
  graszoden: { keuzegroep: "Soort gras", herkenning: ["gazon", "graszoden", "zoden", "graszaad", "grasmat"] },
  kunstgras: { keuzegroep: "Soort kunstgras", herkenning: ["kunstgras", "kunstgazon"] },
  vlonder: { keuzegroep: "Soort vlonder", herkenning: ["vlonder", "terrasplank", "decking", "houten terras"] },
  "haag-beplanting": { keuzegroep: "Soort haag", herkenning: ["haag", "beuk", "liguster", "coniferen", "taxus", "hedera"] },
  "grondwerk-afvoer": { keuzegroep: "Soort grondwerk", herkenning: ["grondwerk", "afvoer", "uitgraven", "ophogen", "zand", "grond", "afgraven"] },
  "boom-planten": { keuzegroep: "Soort boom", herkenning: ["boom", "bomen", "leiboom", "fruitboom", "boompje"] },
  tuinonderhoud: { keuzegroep: "Soort onderhoud", herkenning: ["onderhoud", "snoeien", "wieden", "tuinman per uur", "maaien"] },
};

const METHODE: Record<string, Methode> = { "strekkende-meter": "METER", m2: "M2", "lengte-breedte": "LENGTE_BREEDTE", stuks: "STUK" };

export const IMPORT_TEMPLATES: ImportTemplate[] = [
  ...HOVENIER_PRESETS.filter((p) => VAN_PRESET[p.id]).map<ImportTemplate>((p) => ({
    id: p.id,
    naam: p.naam,
    methode: METHODE[p.rekenmethode],
    eenheid: p.eenheid as ImportTemplate["eenheid"],
    keuzegroep: VAN_PRESET[p.id].keuzegroep,
    herkenning: VAN_PRESET[p.id].herkenning,
  })),
  { id: "overkapping", naam: "Overkapping", methode: "LENGTE_BREEDTE", eenheid: "m2", keuzegroep: "Soort overkapping", herkenning: ["overkapping", "veranda", "tuinhuis", "pergola", "carport", "buitenkeuken"] },
];

export const TEMPLATE_IDS = IMPORT_TEMPLATES.map((t) => t.id);
export const templateVan = (id: string) => IMPORT_TEMPLATES.find((t) => t.id === id);

// Eenheden zoals ze in een prijslijst staan, vertaald naar wat de rekentool kent. Alles wat hier niet in staat is "onbekend".
const EENHEDEN: [RegExp, { methode: Methode; eenheid: "m1" | "m2" | "stuks" }][] = [
  [/^(m1|m¹|mtr|m|meter|strekkende meter|strekkende m|str\.? ?m|lm|lopende meter|per meter)$/i, { methode: "METER", eenheid: "m1" }],
  [/^(m2|m²|vierkante meter|vierkante m|per m2|per m²)$/i, { methode: "M2", eenheid: "m2" }],
  [/^(st|stuk|stuks|per stuk|p\/st|pst|exemplaar)$/i, { methode: "STUK", eenheid: "stuks" }],
];

export function eenheidUitTekst(tekst: string): { methode: Methode; eenheid: "m1" | "m2" | "stuks" } | null {
  const t = tekst.trim().replace(/\.$/, "");
  if (t === "") return null;
  return EENHEDEN.find(([re]) => re.test(t))?.[1] ?? null;
}
