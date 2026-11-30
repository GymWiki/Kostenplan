import { describe, expect, it } from "vitest";
import { effectieveHoeveelheid, vervangenUitleg } from "./hoeveelheid";
import { optie, product, reken } from "./test-helpers";

const regel = (r: ReturnType<typeof reken>, soort: string) => r.regels.filter((x) => x.soort === soort);

describe("effectieveHoeveelheid", () => {
  it("trekt aantal × vervangt af, nooit onder 0 en zonder floating-point-ruis", () => {
    expect(effectieveHoeveelheid(7, [{ naam: "Tussenstuk", aantal: 2, vervangt: 1.8 }, { naam: "Poort", aantal: 1, vervangt: 1.2 }]).effectief).toBe(2.2);
    expect(effectieveHoeveelheid(2, [{ naam: "Poort", aantal: 3, vervangt: 1.2 }]).effectief).toBe(0);
  });
  it("zonder (geldige) vervanger blijft de hoeveelheid precies zoals ze was, ook bij rare waarden", () => {
    expect(effectieveHoeveelheid(13.456, [])).toEqual({ effectief: 13.456, vervangen: [] });
    const rommel = [{ naam: "a", aantal: 0, vervangt: 1 }, { naam: "b", aantal: 2, vervangt: 0 }, { naam: "c", aantal: Number.NaN, vervangt: 1 }, { naam: "d", aantal: 1, vervangt: -2 }, { naam: "e", aantal: Infinity, vervangt: 1 }];
    expect(effectieveHoeveelheid(13.456, rommel)).toEqual({ effectief: 13.456, vervangen: [] });
    expect(effectieveHoeveelheid(Number.NaN, [{ naam: "x", aantal: 1, vervangt: 1 }]).effectief).toBe(0);
  });
  it("legt uit wat er wordt afgehaald, alleen als er iets wordt vervangen", () => {
    const r = effectieveHoeveelheid(7, [{ naam: "Metalen tussenstuk", aantal: 2, vervangt: 1.8 }]);
    expect(vervangenUitleg(7, "m", r)).toBe("7 m − 2 × Metalen tussenstuk (1,8 m) = 3,4 m");
    expect(vervangenUitleg(7, "m", effectieveHoeveelheid(7, []))).toBeNull();
  });
});

describe("rekenkern met extra opties die hoeveelheid vervangen", () => {
  // Schutting per meter: materiaal € 85, tussenstuk (stuk) vervangt 1,8 m, poort (stuk) vervangt 1,2 m.
  const schutting = (vervangt: { tussen?: number | null; poort?: number | null } = {}) =>
    product({
      id: "s",
      eenheid: "m1",
      productiviteit: 5,
      materiaalCategorieen: [{ id: "mat", naam: "Schutting", verplicht: true, materialen: [optie("douglas", "Douglas", 85)] }],
      extraOpties: [
        { id: "tussen", naam: "Metalen tussenstuk", prijs: 40, type: "PER_STUK", vervangtHoeveelheid: "tussen" in vervangt ? vervangt.tussen : 1.8 },
        { id: "poort", naam: "Poort", prijs: 250, type: "PER_STUK", vervangtHoeveelheid: "poort" in vervangt ? vervangt.poort : 1.2 },
      ],
    });

  it("7 m schutting + 2 tussenstukken (1,8 m) + 1 poort (1,2 m) rekent op 2,2 m materiaal; de opties blijven eigen posten", () => {
    const r = reken([schutting()], { hoeveelheden: { s: 7 }, extraKeuzes: { tussen: 2, poort: 1 } });
    const m = regel(r, "materiaal")[0];
    expect(m.aantal).toBe(2.2);
    expect(m.bedragExclCenten).toBe(18700); // 2,2 × € 85
    expect(regel(r, "extra").map((x) => [x.omschrijving, x.aantal, x.bedragExclCenten])).toEqual([["Metalen tussenstuk", 2, 8000], ["Poort", 1, 25000]]);
    const o = r.onderdelen[0];
    expect(o.hoeveelheid).toBe(7);
    expect(o.effectieveHoeveelheid).toBe(2.2);
    expect(o.vervangen.map((v) => v.naam)).toEqual(["Metalen tussenstuk", "Poort"]);
    // De arbeid rekent over de rest: 2,2 m / 5 per dagdeel × € 200 = € 88.
    expect(regel(r, "arbeid")[0].bedragExclCenten).toBe(8800);
  });

  it("bestaande tools (geen vervangt, 0 of leeg) geven hetzelfde totaal als zonder de optie", () => {
    const zonder = reken([schutting({ tussen: null, poort: null })], { hoeveelheden: { s: 7 }, extraKeuzes: { tussen: 2, poort: 1 } });
    const nul = reken([schutting({ tussen: 0, poort: 0 })], { hoeveelheden: { s: 7 }, extraKeuzes: { tussen: 2, poort: 1 } });
    expect(zonder.totaalInclCenten).toBe(nul.totaalInclCenten);
    expect(regel(zonder, "materiaal")[0].aantal).toBe(7);
    expect(zonder.onderdelen[0].vervangen).toEqual([]);
    // Zonder gekozen opties verandert er ook bij een ingestelde waarde niets.
    const geenKeuze = reken([schutting()], { hoeveelheden: { s: 7 } });
    expect(geenKeuze.totaalInclCenten).toBe(reken([schutting({ tussen: null, poort: null })], { hoeveelheden: { s: 7 } }).totaalInclCenten);
  });

  it("alles vervangen: geen materiaalregel van 0, het onderdeel blijft bestaan, nooit negatief of NaN", () => {
    const r = reken([schutting()], { hoeveelheden: { s: 2 }, extraKeuzes: { poort: 3 } });
    expect(regel(r, "materiaal")).toEqual([]);
    expect(r.onderdelen[0].effectieveHoeveelheid).toBe(0);
    expect(regel(r, "extra")[0].aantal).toBe(3);
    expect(Number.isFinite(r.totaalInclCenten)).toBe(true);
    expect(r.regels.every((x) => x.bedragExclCenten >= 0)).toBe(true);
  });

  it("een m²-terras met een uitsparing: 22 m² min 1 boom (2 m²) rekent op 20 m² materiaal", () => {
    const terras = product({
      id: "t",
      eenheid: "m2",
      materiaalCategorieen: [{ id: "tegel", naam: "Tegels", verplicht: true, materialen: [optie("beton", "Betontegel", 40)] }],
      extraOpties: [{ id: "boom", naam: "Uitsparing voor boom", prijs: 0, type: "PER_STUK", vervangtHoeveelheid: 2 }],
    });
    const r = reken([terras], { hoeveelheden: { t: 22 }, extraKeuzes: { boom: 1 } });
    expect(regel(r, "materiaal")[0].aantal).toBe(20);
    expect(regel(r, "materiaal")[0].bedragExclCenten).toBe(80000);
  });
});
