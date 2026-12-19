import type { Kolom } from "./model";

// Layout van de tabel: alleen weergave, geen data. Welke kolommen passen in de beschikbare breedte, en wanneer schakelt de tabel
// over op de compacte lijstweergave (smalle telefoon).
export const SELECTIE_BREEDTE = 36;
export const ACTIE_BREEDTE = 40;
export const NAAM_MIN = 160;
export const RIJ_HOOGTE = 36;
export const KAART_RIJ_HOOGTE = 56;
// Onder deze breedte (px van het tabelvlak) tonen we per regel naam + eenheid, prijs en schakelaar.
export const KAART_GRENS = 560;

export const KOLOM_BREEDTE: Record<Kolom, number> = {
  naam: NAAM_MIN,
  type: 104,
  eenheid: 112,
  prijs: 108,
  prijsMin: 96,
  prijsMax: 96,
  btw: 60,
  actief: 92,
  vervangt: 132,
  tempo: 96,
};

// Eerst weg bij te weinig ruimte: de minst belangrijke kolommen.
const WEG_VOLGORDE: Kolom[] = ["tempo", "vervangt", "btw", "type", "eenheid", "prijsMax", "prijsMin"];
const KAART_KOLOMMEN: Kolom[] = ["naam", "prijs", "prijsMin", "prijsMax", "actief"];

// Compacte lijst: smallere vaste kolommen zodat naam, prijs en schakelaar op 375px passen.
export const KAART_MATEN = { selectie: 32, actie: 36, naamMin: 110, kolom: { prijs: 92, prijsMin: 84, prijsMax: 84, actief: 72 } as Partial<Record<Kolom, number>> };

export function maten(kaart: boolean) {
  return {
    selectie: kaart ? KAART_MATEN.selectie : SELECTIE_BREEDTE,
    actie: kaart ? KAART_MATEN.actie : ACTIE_BREEDTE,
    naamMin: kaart ? KAART_MATEN.naamMin : NAAM_MIN,
    kolom: (k: Kolom) => (kaart ? KAART_MATEN.kolom[k] : undefined) ?? KOLOM_BREEDTE[k],
  };
}

export const rasterBreedte = (kolommen: Kolom[], kaart = false) => {
  const m = maten(kaart);
  return m.selectie + m.actie + kolommen.reduce((a, k) => a + (k === "naam" ? m.naamMin : m.kolom(k)), 0);
};

export function kiesKolommen(gewenst: Kolom[], breedte: number): { kolommen: Kolom[]; kaart: boolean } {
  if (breedte <= 0) return { kolommen: gewenst, kaart: false };
  const kaart = breedte < KAART_GRENS;
  let kolommen = kaart ? gewenst.filter((k) => KAART_KOLOMMEN.includes(k)) : [...gewenst];
  for (const weg of WEG_VOLGORDE) {
    if (rasterBreedte(kolommen, kaart) <= breedte) break;
    kolommen = kolommen.filter((k) => k !== weg);
  }
  return { kolommen, kaart };
}
