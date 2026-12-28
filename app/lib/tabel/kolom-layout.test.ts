import { describe, expect, it } from "vitest";
import { KAART_GRENS, kiesKolommen, rasterBreedte } from "./kolom-layout";
import type { Kolom } from "./model";

const STANDAARD: Kolom[] = ["naam", "type", "eenheid", "prijs", "btw", "actief"];

describe("kiesKolommen", () => {
  it("toont alle gekozen kolommen op brede schermen", () => {
    expect(kiesKolommen(STANDAARD, 1200)).toEqual({ kolommen: STANDAARD, kaart: false });
  });
  it("laat eerst btw, dan type en eenheid vallen als het niet past, en nooit naam, prijs of zichtbaar", () => {
    const smal = kiesKolommen(STANDAARD, 520);
    expect(smal.kolommen).toEqual(expect.arrayContaining(["naam", "prijs", "actief"]));
    expect(smal.kolommen).not.toContain("btw");
    expect(rasterBreedte(smal.kolommen)).toBeLessThanOrEqual(520);
    const midden = kiesKolommen(STANDAARD, 640);
    expect(midden.kolommen).not.toContain("btw");
    expect(midden.kolommen).toContain("eenheid");
  });
  it("past altijd binnen de breedte vanaf de kaartgrens", () => {
    for (let b = KAART_GRENS; b <= 1400; b += 40) {
      const { kolommen } = kiesKolommen(["naam", "type", "eenheid", "prijs", "btw", "actief", "vervangt", "tempo"], b);
      expect(rasterBreedte(kolommen)).toBeLessThanOrEqual(b);
    }
  });
  it("schakelt op een telefoon over op de compacte lijst met alleen naam, prijs en zichtbaar", () => {
    const r = kiesKolommen(STANDAARD, 351);
    expect(r.kaart).toBe(true);
    expect(r.kolommen).toEqual(["naam", "prijs", "actief"]);
    expect(rasterBreedte(r.kolommen, true)).toBeLessThanOrEqual(351);
  });
  it("doet niets zolang de breedte nog onbekend is", () => {
    expect(kiesKolommen(STANDAARD, 0).kolommen).toEqual(STANDAARD);
  });
});
