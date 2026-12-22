import type { Methode } from "@/app/lib/werkzaamheid";
import { HOVENIER_PRESETS } from "./hovenier";

// Koppeling onderdeeltype → de rekenmethodes (eenheden) en de uitleg die erbij passen. Zo biedt bestrating nooit "per meter" of
// "per stuk" aan en toont de editor bij elk type een voorbeeldtekst over wat de klant invult.
export type Onderdeeltype = {
  presetId: string;
  methodes: Methode[];
  // Wat de klant invult, in gewone taal.
  klantInvoer: string;
};

export const ONDERDEELTYPES: Record<string, Onderdeeltype> = {
  schutting: { presetId: "schutting", methodes: ["METER"], klantInvoer: "Je klant vult in hoeveel meter schutting hij wil." },
  bestrating: { presetId: "bestrating", methodes: ["LENGTE_BREEDTE", "M2"], klantInvoer: "Je klant vult lengte en breedte in." },
  graszoden: { presetId: "graszoden", methodes: ["M2", "LENGTE_BREEDTE"], klantInvoer: "Je klant vult in hoeveel m² gazon hij wil." },
  kunstgras: { presetId: "kunstgras", methodes: ["M2", "LENGTE_BREEDTE"], klantInvoer: "Je klant vult in hoeveel m² kunstgras hij wil." },
  vlonder: { presetId: "vlonder", methodes: ["LENGTE_BREEDTE", "M2"], klantInvoer: "Je klant vult lengte en breedte in." },
  "haag-beplanting": { presetId: "haag-beplanting", methodes: ["METER"], klantInvoer: "Je klant vult in hoeveel meter haag hij wil." },
  "grondwerk-afvoer": { presetId: "grondwerk-afvoer", methodes: ["M3"], klantInvoer: "Je klant vult in hoeveel m³ grond of puin het is." },
  "boom-planten": { presetId: "boom-planten", methodes: ["STUK"], klantInvoer: "Je klant vult in hoeveel bomen hij wil." },
  tuinonderhoud: { presetId: "tuinonderhoud", methodes: ["BEZOEK"], klantInvoer: "Je klant vult in hoeveel bezoeken hij wil." },
};

// Welk type is dit onderdeel? Een onderdeel onthoudt zijn startvoorbeeld niet apart; we herkennen het aan icoon en uitleg.
// Een zelfgemaakt onderdeel heeft geen type: dan blijven alle methodes beschikbaar.
export function onderdeeltypeVan(p: { icoon?: string | null; omschrijving?: string | null; presetId?: string | null }): Onderdeeltype | null {
  if (p.presetId && ONDERDEELTYPES[p.presetId]) return ONDERDEELTYPES[p.presetId];
  const preset = HOVENIER_PRESETS.find((x) => x.icoon === p.icoon && x.uitleg === (p.omschrijving ?? ""));
  return preset ? (ONDERDEELTYPES[preset.id] ?? null) : null;
}

// De methodes die bij dit type passen. De huidige keuze blijft altijd zichtbaar, ook als die niet bij het type past.
export function toegestaneMethodes(type: Onderdeeltype | null, huidig: Methode | null, alle: Methode[]): Methode[] {
  if (!type) return alle;
  return alle.filter((m) => type.methodes.includes(m) || m === huidig);
}
