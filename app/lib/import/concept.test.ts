import { describe, expect, it } from "vitest";
import { bouwConcept, heeftBlokkerend } from "./concept";
import { VRAGENLIJST_STANDAARD, leesVragenlijst } from "./vragenlijst";
import { leesBestand } from "./bestand";
import { aiJsonSchema, AiUitvoer, type AiUitvoerType } from "./ai-schema";
import { bouwInvoer } from "./prompt";

const enc = (s: string) => new TextEncoder().encode(s);
const regel = (bronRij: number, naam: string, prijsTekst: string, zekerheid = 0.9) => ({ bronRij, naam, prijsTekst, zekerheid });
const onderdeel = (o: Partial<AiUitvoerType["onderdelen"][number]> = {}): AiUitvoerType["onderdelen"][number] => ({
  template: "schutting", naam: "Schutting", eenheidTekst: "m1", werktempoTekst: "", werktempoPer: "ONBEKEND", materialen: [], extras: [], zekerheid: 0.9, opmerking: "", ...o,
});

const RUW = {
  rijen: [
    { bron: 2, cellen: ["Schutting douglas", "m1", "85,50"] },
    { bron: 3, cellen: ["Schutting beton", "m1", "110"] },
    { bron: 4, cellen: ["Poort", "stuks", "€ 150,-"] },
    { bron: 5, cellen: ["Bestrating klinker", "m2", ""] },
    { bron: 6, cellen: ["Tegel 60x60", "bos", "45"] },
    { bron: 7, cellen: ["Plaatsen schutting, 10 m1 per dag", "", ""] },
  ],
};
const bouw = (ai: AiUitvoerType, v = VRAGENLIJST_STANDAARD) => bouwConcept({ bedrijfsnaam: "Tuin & Zo", ruw: RUW, ai, vragenlijst: v });

describe("bouwConcept: een nette lijst", () => {
  const ai: AiUitvoerType = {
    onderdelen: [onderdeel({ materialen: [regel(2, "Schutting douglas", "85,50"), regel(3, "Schutting beton", "110")], extras: [{ ...regel(4, "Poort", "€ 150,-"), type: "PER_STUK", altijd: false }], werktempoTekst: "10", werktempoPer: "DAG" })],
    overgeslagen: [],
  };
  it("maakt een geldig concept met prijzen uit het bestand en zonder blokkades", () => {
    const r = bouw(ai);
    expect(r.draft).not.toBeNull();
    const d = r.draft!.calculator.werkzaamheden[0].draft;
    expect(d.methode).toBe("METER");
    expect(d.materialen.map((m) => [m.naam, m.prijs])).toEqual([["Schutting douglas", "85,5"], ["Schutting beton", "110"]]);
    expect(d.extras?.map((e) => [e.naam, e.prijs, e.type])).toEqual([["Poort", "150", "PER_STUK"]]);
    expect(d.productiviteit).toBe("1,25"); // 10 per dag van 8 uur
    expect(r.draft!.tarieven).toEqual({ tarief: 55, voorrijkosten: 35, transport: 0 });
    expect(heeftBlokkerend(r.meldingen)).toBe(false);
    expect(r.bronnen[0].materialen[0]).toMatchObject({ bronRij: 2, cellen: ["Schutting douglas", "m1", "85,50"] });
  });
  it("rekent inkoopprijzen met opslag om als de hovenier dat zo instelt", () => {
    const r = bouw(ai, { ...VRAGENLIJST_STANDAARD, prijsBasis: "INKOOP", marge: 20 });
    expect(r.draft!.calculator.werkzaamheden[0].draft.materialen.map((m) => m.prijs)).toEqual(["102,6", "132"]);
  });
});

describe("bouwConcept: ontbrekende, onbekende en verzonnen gegevens", () => {
  it("een ontbrekende prijs blijft leeg en blokkeert (nooit een gok)", () => {
    const r = bouw({ onderdelen: [onderdeel({ template: "bestrating", naam: "Bestrating", eenheidTekst: "m2", materialen: [regel(5, "Bestrating klinker", "")] })], overgeslagen: [] });
    expect(r.draft!.calculator.werkzaamheden[0].draft.materialen[0].prijs).toBe("");
    expect(r.meldingen.some((m) => m.ernst === "blokkerend" && m.tekst.includes("Prijs ontbreekt"))).toBe(true);
  });
  it("een onbekende eenheid geeft geen rekenmethode en blokkeert", () => {
    const r = bouw({ onderdelen: [onderdeel({ eenheidTekst: "bos", materialen: [regel(6, "Tegel 60x60", "45")] })], overgeslagen: [] });
    expect(r.draft!.calculator.werkzaamheden[0].draft.methode).toBeNull();
    expect(r.meldingen.some((m) => m.ernst === "blokkerend" && m.tekst.includes('Onbekende eenheid "bos"'))).toBe(true);
  });
  it("zonder eenheid in het bestand gebruikt een bekend onderdeel de standaard (met een melding), een onbekend onderdeel niet", () => {
    const a = bouw({ onderdelen: [onderdeel({ eenheidTekst: "", materialen: [regel(2, "Schutting douglas", "85,50")] })], overgeslagen: [] });
    expect(a.draft!.calculator.werkzaamheden[0].draft.methode).toBe("METER");
    expect(a.meldingen.some((m) => m.ernst === "let-op" && m.veld === "eenheid")).toBe(true);
    const b = bouw({ onderdelen: [onderdeel({ template: "overig", eenheidTekst: "", materialen: [regel(2, "Schutting douglas", "85,50")] })], overgeslagen: [] });
    expect(b.draft!.calculator.werkzaamheden[0].draft.methode).toBeNull();
    expect(heeftBlokkerend(b.meldingen)).toBe(true);
  });
  it("een prijs die niet in de bronrij staat wordt niet overgenomen", () => {
    const r = bouw({ onderdelen: [onderdeel({ materialen: [regel(2, "Schutting douglas", "99,00")] })], overgeslagen: [] });
    expect(r.draft!.calculator.werkzaamheden[0].draft.materialen[0].prijs).toBe("");
    expect(r.meldingen.some((m) => m.tekst.includes("staat niet in rij 2"))).toBe(true);
  });
  it("een regel zonder bestaande bronrij valt weg; een naam die niet in de rij staat krijgt weinig zekerheid", () => {
    const r = bouw({ onderdelen: [onderdeel({ materialen: [regel(99, "Spook", "10"), regel(2, "Iets heel anders", "85,50")] })], overgeslagen: [] });
    expect(r.meldingen.some((m) => m.tekst.includes("R99"))).toBe(true);
    expect(r.bronnen[0].materialen[0].zekerheid).toBeLessThanOrEqual(0.4);
  });
  it("onrealistische prijzen, dubbelen en een werktempo dat niet in het bestand staat", () => {
    const rijen = { rijen: [{ bron: 1, cellen: ["Goud schutting", "m1", "250000"] }, { bron: 2, cellen: ["Goud schutting", "m1", "5"] }] };
    const r = bouwConcept({ bedrijfsnaam: "X", ruw: rijen, vragenlijst: VRAGENLIJST_STANDAARD, ai: { onderdelen: [onderdeel({ werktempoTekst: "40", werktempoPer: "DAG", materialen: [regel(1, "Goud schutting", "250000"), regel(2, "Goud schutting", "5")] })], overgeslagen: [] } });
    expect(r.meldingen.some((m) => m.tekst.includes("onrealistisch hoog"))).toBe(true);
    expect(r.meldingen.some((m) => m.tekst.includes("dubbel"))).toBe(true);
    expect(r.draft!.calculator.werkzaamheden[0].draft.productiviteit).toBe("");
  });
  it("een lege uitkomst geeft een concept zonder onderdelen en een blokkade", () => {
    const r = bouw({ onderdelen: [], overgeslagen: [{ bronRij: 7, reden: "geen prijs" }] });
    expect(r.draft!.calculator.werkzaamheden).toEqual([]);
    expect(heeftBlokkerend(r.meldingen)).toBe(true);
  });
});

describe("hele keten zonder taalmodel: rommelige en lege bestanden", () => {
  it("een rommelig bestand wordt netjes ingelezen tot een invoertekst", async () => {
    const r = await leesBestand(enc("\n;;;\n;Product;Eenheid;Prijs excl\n;Zoden rol;m2;4,95\n\n;Kunstgras 30mm;m2;\n"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const tekst = bouwInvoer(r.ruw);
    expect(tekst).toContain("Kolommen: Product\tEenheid\tPrijs excl");
    expect(tekst).toContain("R3\tZoden rol\tm2\t4,95");
    expect(tekst).toContain("R4\tKunstgras 30mm\tm2\t");
  });
  it("een leeg bestand komt er niet doorheen", async () => {
    expect(await leesBestand(enc(""))).toEqual({ ok: false, fout: "leeg" });
    expect(await leesBestand(enc("Product;Prijs\n"))).toEqual({ ok: false, fout: "leeg" });
  });
});

describe("AI-schema en vragenlijst", () => {
  it("het JSON-schema voor het model heeft geen extra eigenschappen en valideert een voorbeeld", () => {
    const schema = JSON.stringify(aiJsonSchema());
    expect(schema).toContain('"additionalProperties":false');
    expect(AiUitvoer.safeParse({ onderdelen: [], overgeslagen: [] }).success).toBe(true);
    expect(AiUitvoer.safeParse({ onderdelen: [{ naam: "x" }], overgeslagen: [] }).success).toBe(false);
  });
  it("de vragenlijst leest komma's, weigert negatieve bedragen en vraagt de opslag alleen bij inkoopprijzen", () => {
    const f = (o: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(o)) fd.set(k, v); return fd; };
    const goed = leesVragenlijst(f({ uurtarief: "52,50", voorrijkosten: "0", btw: "21", prijsBasis: "VERKOOP", werkgebied: "Zwolle" }));
    expect(goed).toMatchObject({ ok: true, waarde: { uurtarief: 52.5, voorrijkosten: 0, minimumkosten: null, btw: 21, marge: 0 } });
    expect(leesVragenlijst(f({ uurtarief: "-1", voorrijkosten: "", btw: "21" }))).toMatchObject({ ok: false, fouten: { uurtarief: expect.any(String), voorrijkosten: expect.any(String) } });
    expect(leesVragenlijst(f({ uurtarief: "50", voorrijkosten: "10", btw: "21", prijsBasis: "INKOOP" }))).toMatchObject({ ok: false, fouten: { marge: expect.any(String) } });
    expect(leesVragenlijst(f({ uurtarief: "50", voorrijkosten: "10", btw: "13" }))).toMatchObject({ ok: false, fouten: { btw: expect.any(String) } });
  });
});
