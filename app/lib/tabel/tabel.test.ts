import { describe, expect, it } from "vitest";
import { bouwPreviewProduct, draftVanProduct, type ExtraRij, type MateriaalRij, type ProductMetRelaties } from "@/app/lib/werkzaamheid";
import { bouwRijen, pasWijzigingenToe, remapIds, STANDAARD_WEERGAVE, verplaatsRij, voegRijToe, type RijRef, type Weergave } from "@/app/lib/tabel/model";
import { bulkPas } from "@/app/lib/tabel/bulk";
import { controleerPlan, exporteerCsv, maakImportPlan, maakPlakPlan, parseTsv, pasImportToe } from "@/app/lib/tabel/plak";
import { LEGE_UNDO, ongedaan, opnieuw, voegStapToe, zonderProduct } from "@/app/lib/tabel/undo";
import { validateDraftVoorTest } from "./test-hulp";

const mat = (sleutel: string, naam: string, prijs: string, extra: Partial<MateriaalRij> = {}): MateriaalRij => ({ sleutel, id: sleutel, naam, prijs, prijsMin: prijs, prijsMax: prijs, productiviteitOverride: "", isVoorbeeld: false, actief: true, ...extra });
const ext = (sleutel: string, naam: string, prijs: string, extra: Partial<ExtraRij> = {}): ExtraRij => ({ sleutel, id: sleutel, naam, prijs, type: "PER_STUK", altijd: false, vervangt: "", actief: true, ...extra });

function maak(id: string, naam: string, materialen: MateriaalRij[], extras: ExtraRij[] = [], methode: "M2" | "METER" | "STUK" = "M2"): ProductMetRelaties {
  const p = bouwPreviewProduct({
    toolId: "t",
    inclusiefInactief: true,
    draft: { naam, methode, productiviteit: "10", werktempoEenheid: "DAGDEEL", transportPerDag: false, bandbreedte: false, werktempoPerMateriaal: false, materialen, extras },
  });
  return { ...p, id };
}
const W = (w: Partial<Weergave> = {}): Weergave => ({ ...STANDAARD_WEERGAVE, btw: "21%", ...w });
const mref = (productId: string, sleutel: string): RijRef => ({ soort: "materiaal", productId, sleutel });
const eref = (productId: string, sleutel: string): RijRef => ({ soort: "extra", productId, sleutel });
const oref = (productId: string): RijRef => ({ soort: "onderdeel", productId });

const bestrating = () => maak("p1", "Bestrating", [mat("m1", "Klinker", "30"), mat("m2", "Tegel", "25,5"), mat("m3", "Natuursteen", "0", { actief: false })], [ext("e1", "Afvoer oude bestrating", "12", { altijd: true }), ext("e2", "Zandbed", "5")]);
const schutting = () => maak("p2", "Schutting", [mat("s1", "Hout", "40")], [], "METER");

describe("bouwRijen", () => {
  it("toont onderdeel → groep → rijen, met type en btw", () => {
    const rijen = bouwRijen([bestrating(), schutting()], W());
    expect(rijen.map((r) => r.key)).toEqual(["p:p1", "g:p1:materialen", "m:p1:m1", "m:p1:m2", "m:p1:m3", "g:p1:extras", "e:p1:e1", "e:p1:e2", "p:p2", "g:p2:materialen", "m:p2:s1"]);
    const e1 = rijen.find((r) => r.key === "e:p1:e1")!;
    expect(e1.waarden.type).toBe("Toeslag");
    expect(e1.waarden.btw).toBe("21%");
    expect(e1.waarden.eenheid).toBe("per stuk");
    expect(rijen.find((r) => r.key === "m:p1:m1")!.waarden.eenheid).toBe("per m²");
  });
  it("toont verborgen materialen gedimd (actief=false) en markeert ontbrekende prijzen", () => {
    const rijen = bouwRijen([bestrating()], W());
    const m3 = rijen.find((r) => r.key === "m:p1:m3")!;
    expect(m3.actief).toBe(false);
    expect(m3.prijsOntbreekt).toBe(true);
    expect(bouwRijen([bestrating()], W({ prijsOntbreekt: true })).filter((r) => r.ref && r.soort !== "onderdeel").map((r) => r.key)).toEqual(["m:p1:m3"]);
  });
  it("klapt een onderdeel en een groep in", () => {
    expect(bouwRijen([bestrating()], W({ ingeklapt: new Set(["p:p1"]) })).map((r) => r.key)).toEqual(["p:p1"]);
    expect(bouwRijen([bestrating()], W({ ingeklapt: new Set(["g:p1:materialen"]) })).map((r) => r.key)).toEqual(["p:p1", "g:p1:materialen", "g:p1:extras", "e:p1:e1", "e:p1:e2"]);
  });
  it("zoekt, filtert op onderdeel/type/zichtbaar en sorteert", () => {
    const p = [bestrating(), schutting()];
    expect(bouwRijen(p, W({ zoek: "tegel" })).map((r) => r.key)).toEqual(["p:p1", "g:p1:materialen", "m:p1:m2"]);
    expect(bouwRijen(p, W({ onderdeel: "p2" })).map((r) => r.key)[0]).toBe("p:p2");
    expect(bouwRijen(p, W({ type: "toeslag" })).filter((r) => r.ref && r.soort !== "onderdeel").map((r) => r.key)).toEqual(["e:p1:e1"]);
    expect(bouwRijen(p, W({ zichtbaar: "nee" })).filter((r) => r.soort === "materiaal").map((r) => r.key)).toEqual(["m:p1:m3"]);
    const gesorteerd = bouwRijen(p, W({ sorteer: { kolom: "prijs", richting: "aflopend" } })).filter((r) => r.soort === "materiaal" && r.productId === "p1");
    expect(gesorteerd.map((r) => r.key)).toEqual(["m:p1:m1", "m:p1:m2", "m:p1:m3"]);
  });
});

describe("pasWijzigingenToe", () => {
  it("accepteert komma én punt en slaat bedragen op met 2 decimalen precies", () => {
    for (const [invoer, verwacht] of [["31,5", "31,5"], ["31.5", "31,5"], ["€ 1.250,50", "1250,5"], ["12", "12"]] as const) {
      const r = pasWijzigingenToe(bestrating(), "t", [{ ref: mref("p1", "m1"), kolom: "prijs", tekst: invoer }]);
      expect(r.uitkomsten[0]).toEqual({ ok: true });
      expect(draftVanProduct(r.product).materialen[0].prijs).toBe(verwacht);
    }
  });
  it("weigert ongeldige waarden en laat het product ongemoeid", () => {
    const p = bestrating();
    for (const [kolom, tekst] of [["prijs", "-5"], ["prijs", "abc"], ["prijs", ""], ["prijs", "9999999"], ["naam", "  "], ["actief", "misschien"]] as const) {
      const r = pasWijzigingenToe(p, "t", [{ ref: mref("p1", "m1"), kolom, tekst }]);
      expect(r.uitkomsten[0].ok).toBe(false);
      expect(r.product).toBe(p);
    }
    const eenheid = pasWijzigingenToe(p, "t", [{ ref: eref("p1", "e2"), kolom: "eenheid", tekst: "per kilo" }]);
    expect(eenheid.uitkomsten[0]).toMatchObject({ ok: false });
  });
  it("past naam, eenheid, tempo en zichtbaarheid van een onderdeel aan", () => {
    const r = pasWijzigingenToe(bestrating(), "t", [
      { ref: oref("p1"), kolom: "naam", tekst: "Terras" },
      { ref: oref("p1"), kolom: "eenheid", tekst: "Per meter" },
      { ref: oref("p1"), kolom: "tempo", tekst: "12,5" },
      { ref: oref("p1"), kolom: "actief", tekst: "Nee" },
    ]);
    expect(r.uitkomsten.every((u) => u.ok)).toBe(true);
    expect(r.product.naam).toBe("Terras");
    expect(r.product.eenheid).toBe("m1");
    expect(r.product.productiviteit).toBe(12.5);
    expect(r.product.actief).toBe(false);
  });
  it("past een extra aan: type, eenheid, vervangt", () => {
    const r = pasWijzigingenToe(bestrating(), "t", [
      { ref: eref("p1", "e2"), kolom: "type", tekst: "Toeslag" },
      { ref: eref("p1", "e2"), kolom: "eenheid", tekst: "per m²" },
      { ref: eref("p1", "e2"), kolom: "vervangt", tekst: "1,2" },
    ]);
    expect(r.uitkomsten.every((u) => u.ok)).toBe(true);
    const e = draftVanProduct(r.product).extras!.find((x) => x.sleutel === "e2")!;
    expect(e).toMatchObject({ altijd: true, type: "PER_EENHEID", vervangt: "1,2" });
  });
  it("houdt verborgen rijen in het product en schrijft zichtbaarheid van een rij", () => {
    const r = pasWijzigingenToe(bestrating(), "t", [{ ref: mref("p1", "m1"), kolom: "actief", tekst: "nee" }]);
    expect(r.product.materiaalCategorieen[0].materialen).toHaveLength(3);
    expect(r.product.materiaalCategorieen[0].materialen[0].actief).toBe(false);
    expect(validateDraftVoorTest(draftVanProduct(r.product))).toBeNull();
  });
  it("weigert van/tot buiten een bandbreedte en tempo zonder werktempo per materiaal", () => {
    const p = bestrating();
    expect(pasWijzigingenToe(p, "t", [{ ref: mref("p1", "m1"), kolom: "prijsMin", tekst: "1" }]).uitkomsten[0].ok).toBe(false);
    expect(pasWijzigingenToe(p, "t", [{ ref: mref("p1", "m1"), kolom: "tempo", tekst: "1" }]).uitkomsten[0].ok).toBe(false);
  });
});

describe("rijen toevoegen, dupliceren en verplaatsen", () => {
  it("voegt een geldige nieuwe rij toe en blijft opslaanbaar", () => {
    const r = voegRijToe(bestrating(), "t", "materialen", "m1");
    if ("fout" in r) throw new Error(r.fout);
    const d = draftVanProduct(r.product);
    expect(d.materialen.map((m) => m.naam)).toEqual(["Klinker", "Nieuw materiaal", "Tegel", "Natuursteen"]);
    expect(validateDraftVoorTest(d)).toBeNull();
  });
  it("verplaatst een rij", () => {
    const r = verplaatsRij(bestrating(), "t", mref("p1", "m1"), 1)!;
    expect(draftVanProduct(r.product).materialen.map((m) => m.sleutel)).toEqual(["m2", "m1", "m3"]);
  });
});

describe("remapIds", () => {
  it("vervangt tijdelijke id's door de echte", () => {
    const r = voegRijToe(bestrating(), "t", "materialen");
    if ("fout" in r) throw new Error();
    const voorbeeldId = draftVanProduct(r.product).materialen.find((m) => m.naam === "Nieuw materiaal")!.id!;
    expect(r.ref.sleutel).toBe(voorbeeldId);
    const na = remapIds(r.product, { [voorbeeldId]: "echt-1" });
    expect(na.materiaalCategorieen[0].materialen.some((m) => m.id === "echt-1")).toBe(true);
    expect(remapIds(na, { x: "y" })).toBe(na);
  });
});

describe("bulk", () => {
  it("verhoogt 50 prijzen met 10% in één stap, afgerond op centen", () => {
    const mats = Array.from({ length: 50 }, (_, i) => mat(`x${i}`, `Mat ${i}`, String(10 + i) + ",33"));
    const p = maak("pg", "Groot", mats);
    const refs = mats.map((m) => mref("pg", m.sleutel));
    const u = bulkPas([p], "t", refs, { soort: "prijsProcent", procent: 10 });
    expect(u.rijen).toBe(50);
    expect(u.fouten).toEqual([]);
    const na = draftVanProduct(u.producten.get("pg")!).materialen;
    expect(na[0].prijs).toBe("11,36"); // 10,33 × 1,1 = 11,363
    expect(na[49].prijs).toBe("65,26"); // 59,33 × 1,1 = 65,263
  });
  it("past bedrag, afronden en zetten toe en komt nooit onder 0", () => {
    const p = bestrating();
    const refs = [mref("p1", "m1"), mref("p1", "m2"), eref("p1", "e2")];
    expect(draftVanProduct(bulkPas([p], "t", refs, { soort: "prijsBedrag", bedrag: -100 }).producten.get("p1")!).materialen[0].prijs).toBe("0");
    const afgerond = bulkPas([p], "t", refs, { soort: "afronden", stap: 0.5 }).producten.get("p1")!;
    expect(draftVanProduct(afgerond).materialen[1].prijs).toBe("25,5");
    const gezet = bulkPas([p], "t", refs, { soort: "prijsZet", bedrag: 7 }).producten.get("p1")!;
    expect(draftVanProduct(gezet).extras!.find((e) => e.sleutel === "e2")!.prijs).toBe("7");
  });
  it("zet zichtbaarheid en eenheid van extra's in bulk", () => {
    const p = bestrating();
    const u = bulkPas([p], "t", [mref("p1", "m1"), eref("p1", "e1"), eref("p1", "e2")], { soort: "actief", waarde: false });
    const d = draftVanProduct(u.producten.get("p1")!);
    expect(d.materialen[0].actief).toBe(false);
    expect(d.extras!.every((e) => e.actief === false)).toBe(true);
    const eh = bulkPas([p], "t", [eref("p1", "e1"), mref("p1", "m1")], { soort: "eenheid", tekst: "per m²" });
    expect(eh.overgeslagen).toBe(1);
    expect(draftVanProduct(eh.producten.get("p1")!).extras![0].type).toBe("PER_EENHEID");
  });
  it("verwijdert maar laat minstens één materiaal staan", () => {
    const p = bestrating();
    const alles = bulkPas([p], "t", [mref("p1", "m1"), mref("p1", "m2"), mref("p1", "m3")], { soort: "verwijder" });
    expect(alles.producten.size).toBe(0);
    expect(alles.fouten[0]).toMatch(/minstens één materiaal/);
    const deel = bulkPas([p], "t", [mref("p1", "m1"), eref("p1", "e2")], { soort: "verwijder" });
    expect(draftVanProduct(deel.producten.get("p1")!).materialen).toHaveLength(2);
  });
  it("verplaatst rijen naar een ander onderdeel in één stap", () => {
    const u = bulkPas([bestrating(), schutting()], "t", [mref("p1", "m1"), eref("p1", "e2")], { soort: "verplaats", naarProductId: "p2" });
    expect(u.rijen).toBe(2);
    const naar = draftVanProduct(u.producten.get("p2")!);
    expect(naar.materialen.map((m) => m.naam)).toEqual(["Hout", "Klinker"]);
    expect(naar.materialen[1].id).toMatch(/^voorbeeld-nieuw-/);
    expect(naar.extras!.map((e) => e.naam)).toEqual(["Zandbed"]);
    expect(draftVanProduct(u.producten.get("p1")!).materialen.map((m) => m.sleutel)).toEqual(["m2", "m3"]);
  });
});

describe("plakken", () => {
  const rijen = () => bouwRijen([bestrating(), schutting()], W());
  const kolommen = ["naam", "type", "eenheid", "prijs", "btw", "actief", "vervangt", "tempo"] as const;
  const kol = [...kolommen];
  it("parseert TSV met aanhalingstekens (Excel/Sheets)", () => {
    expect(parseTsv('Klinker\t31,5\r\n"Tegel\nbreed"\t26\r\n')).toEqual([["Klinker", "31,5"], ["Tegel\nbreed", "26"]]);
  });
  it("plakt een prijskolom uit Excel over meerdere rijen", () => {
    const r = rijen();
    const start = { rij: r.findIndex((x) => x.key === "m:p1:m1"), kolom: kol.indexOf("prijs") };
    const plan = maakPlakPlan(r, kol, start, parseTsv("31,5\n26\n41"));
    expect(plan.edits.map((e) => [e.ref.sleutel, e.tekst])).toEqual([["m1", "31,5"], ["m2", "26"], ["m3", "41"]]);
    expect(plan.ambigu).toBe(false);
    const u = controleerPlan([bestrating(), schutting()], "t", plan.edits);
    expect(u.fouten).toEqual([]);
  });
  it("plakt een blok met naam + prijs, slaat een kopregel over", () => {
    const r = rijen();
    const plan = maakPlakPlan(r, kol, { rij: r.findIndex((x) => x.key === "m:p1:m1"), kolom: 0 }, parseTsv("Naam\tType\tEenheid\tPrijs\nKlinker XL\t\t\t33\nTegel XL\t\t\t27"));
    expect(plan.edits.filter((e) => e.kolom === "naam").map((e) => e.tekst)).toEqual(["Klinker XL", "Tegel XL"]);
  });
  it("vraagt een preview bij een blok dat niet past of waar iets wordt overgeslagen", () => {
    const r = rijen();
    const laatste = r.length - 1;
    const plan = maakPlakPlan(r, kol, { rij: laatste, kolom: kol.indexOf("prijs") }, parseTsv("1\n2\n3"));
    expect(plan.ambigu).toBe(true);
    const typeKolom = maakPlakPlan(r, kol, { rij: r.findIndex((x) => x.key === "m:p1:m1"), kolom: kol.indexOf("type") }, parseTsv("a\tb\nc\td"));
    expect(typeKolom.ambigu).toBe(true);
  });
  it("vult één waarde over een selectie en rapporteert ongeldige cellen", () => {
    const r = rijen();
    const sel = [r.findIndex((x) => x.key === "m:p1:m1"), r.findIndex((x) => x.key === "m:p1:m2")].map((i) => ({ rij: i, kolom: kol.indexOf("prijs") }));
    const plan = maakPlakPlan(r, kol, sel[0], [["abc"]], sel);
    expect(plan.edits).toHaveLength(2);
    const c = controleerPlan([bestrating()], "t", plan.edits);
    expect(c.goed).toHaveLength(0);
    expect(c.fouten).toHaveLength(2);
  });
});

describe("csv", () => {
  const p = () => [bestrating(), schutting()];
  const huidig = (x: ProductMetRelaties) => bouwRijen([x], W());
  it("exporteert met ; en BOM en leest het zelf weer in zonder wijzigingen", () => {
    const csv = exporteerCsv(p(), "21%", huidig);
    expect(csv.startsWith("\uFEFFId;Onderdeel;Soort")).toBe(true);
    const matrix = csv.replace("\uFEFF", "").split("\r\n").map((r) => r.split(";"));
    const plan = maakImportPlan(p(), "t", matrix, huidig);
    expect(plan.fouten).toEqual([]);
    expect(plan.gewijzigd).toEqual([]);
    expect(plan.nieuw).toEqual([]);
  });
  it("toont nieuw, gewijzigd en fouten vooraf en past ze daarna toe", () => {
    const matrix = [
      ["Id", "Onderdeel", "Soort", "Naam", "Prijs"],
      ["m1", "Bestrating", "Materiaal", "Klinker", "35,00"],
      ["", "Bestrating", "Materiaal", "Rood klinker", "28"],
      ["", "Schutting", "Toeslag", "Montage", "50"],
      ["m2", "Bestrating", "Materiaal", "Tegel", "veel"],
      ["", "Bestaatniet", "Materiaal", "X", "1"],
    ];
    const plan = maakImportPlan(p(), "t", matrix, huidig);
    expect(plan.gewijzigd).toHaveLength(1);
    expect(plan.nieuw).toHaveLength(2);
    expect(plan.fouten.map((f) => f.regel)).toEqual([5, 6]);
    const na = pasImportToe(p(), "t", plan);
    const d1 = draftVanProduct(na.get("p1")!);
    expect(d1.materialen[0].prijs).toBe("35");
    expect(d1.materialen.map((m) => m.naam)).toContain("Rood klinker");
    const d2 = draftVanProduct(na.get("p2")!);
    expect(d2.extras![0]).toMatchObject({ naam: "Montage", prijs: "50", altijd: true });
  });
  it("weigert een bestand zonder herkenbare kolommen", () => {
    expect(maakImportPlan(p(), "t", [["a", "b"], ["1", "2"]], huidig).fouten).toHaveLength(1);
  });
});

describe("undo", () => {
  it("zet een stap terug en opnieuw, en vergeet stappen van verwijderde onderdelen", () => {
    const a = bestrating();
    const b = pasWijzigingenToe(a, "t", [{ ref: mref("p1", "m1"), kolom: "prijs", tekst: "1" }]).product;
    let s = voegStapToe(LEGE_UNDO, { label: "x", voor: new Map([["p1", a]]), na: new Map([["p1", b]]) });
    const u = ongedaan(s)!;
    expect(u.stap.voor.get("p1")).toBe(a);
    s = u.stand;
    expect(opnieuw(s)!.stap.na.get("p1")).toBe(b);
    expect(zonderProduct(s, "p1").redo).toHaveLength(0);
    expect(ongedaan(LEGE_UNDO)).toBeNull();
  });
});
