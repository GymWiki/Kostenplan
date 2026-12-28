import Papa from "papaparse";
import type { ProductMetRelaties } from "@/app/lib/werkzaamheid";
import { parseGetal as parseStreng } from "@/app/lib/getal";
import {
  KOLOMMEN,
  leesJaNee,
  pasWijzigingenToe,
  voegRijToe,
  TYPE_LABEL,
  type CelEdit,
  type Kolom,
  type RijRef,
  type TabelRij,
} from "@/app/lib/tabel/model";

// Plakken (TSV uit Excel/Google Sheets of uit de tabel zelf) en CSV-import/export.

export function parseTsv(tekst: string): string[][] {
  const r = Papa.parse<string[]>(tekst.replace(/\r\n?/g, "\n").replace(/\n$/, ""), { delimiter: "\t", skipEmptyLines: false });
  return r.data.map((rij) => rij.map((c) => c.trim()));
}

export const naarTsv = (matrix: string[][]) => matrix.map((r) => r.map((c) => (/[\t\n"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join("\t")).join("\n");

// Een geplakt blok dat met de kolomkoppen begint (zoals bij kopiëren uit de tabel of een sheet) slaat die eerste regel over.
export function haalKopWeg(matrix: string[][]): string[][] {
  const eerste = matrix[0];
  if (!eerste || matrix.length < 2) return matrix;
  const treffers = eerste.filter((c) => KOLOMMEN.some((k) => k.label.toLowerCase() === c.trim().toLowerCase())).length;
  return treffers >= 2 && treffers >= eerste.length - 1 ? matrix.slice(1) : matrix;
}

export type PlakFout = { rij: number; kolom: Kolom; tekst: string; melding: string };
export type PlakPlan = {
  edits: CelEdit[];
  fouten: PlakFout[];
  overgeslagen: number; // cellen die nergens passen (niet-bewerkbaar of buiten de tabel)
  // Onduidelijk (blok groter dan wat er past, of fouten): toon eerst een preview.
  ambigu: boolean;
  cellen: number;
};

// Plakt `matrix` vanaf (startRij, startKolom) in de zichtbare rijen. Eén waarde over meerdere geselecteerde cellen vult ze allemaal.
export function maakPlakPlan(
  rijen: TabelRij[],
  kolommen: Kolom[],
  start: { rij: number; kolom: number },
  matrix: string[][],
  selectie?: { rij: number; kolom: number }[]
): PlakPlan {
  const plan: PlakPlan = { edits: [], fouten: [], overgeslagen: 0, ambigu: false, cellen: 0 };
  const data = haalKopWeg(matrix);
  const enkel = data.length === 1 && data[0].length === 1;

  const probeer = (rij: TabelRij | undefined, kolom: Kolom | undefined, tekst: string) => {
    // Een niet-bewerkbare cel die leeg is of al dezelfde waarde heeft (bv. de kolom Soort bij een geplakt blok uit deze tabel) is geen probleem.
    if (rij && kolom && !rij.bewerkbaar.includes(kolom) && (tekst.trim() === "" || tekst.trim() === rij.waarden[kolom])) return;
    plan.cellen++;
    if (!rij || !rij.ref || !kolom || !rij.bewerkbaar.includes(kolom)) {
      plan.overgeslagen++;
      return;
    }
    plan.edits.push({ ref: rij.ref, kolom, tekst });
  };

  if (enkel && selectie && selectie.length > 1) {
    for (const s of selectie) probeer(rijen[s.rij], kolommen[s.kolom], data[0][0]);
    return plan;
  }

  // Groepskoppen tellen niet mee als doelrij.
  const doelen = rijen.map((r, i) => ({ r, i })).filter((x) => x.r.soort !== "groep" && x.i >= start.rij);
  data.forEach((regel, ri) => {
    const doel = doelen[ri];
    regel.forEach((tekst, ci) => {
      const kolom = kolommen[start.kolom + ci];
      probeer(doel?.r, kolom, tekst);
    });
  });
  const past = data.length <= doelen.length && data.every((regel) => start.kolom + regel.length <= kolommen.length);
  plan.ambigu = !enkel && (!past || plan.overgeslagen > 0);
  return plan;
}

// Valideert een plan tegen de huidige producten (zonder iets te wijzigen) zodat de preview fouten kan tonen.
export function controleerPlan(producten: ProductMetRelaties[], toolId: string, edits: CelEdit[]): { goed: CelEdit[]; fouten: (PlakFout & { ref: RijRef })[] } {
  const perProduct = new Map<string, CelEdit[]>();
  for (const e of edits) perProduct.set(e.ref.productId, [...(perProduct.get(e.ref.productId) ?? []), e]);
  const goed: CelEdit[] = [];
  const fouten: (PlakFout & { ref: RijRef })[] = [];
  for (const [pid, lijst] of perProduct) {
    const p = producten.find((x) => x.id === pid);
    if (!p) continue;
    const r = pasWijzigingenToe(p, toolId, lijst);
    r.uitkomsten.forEach((u, i) => {
      if (u.ok) goed.push(lijst[i]);
      else fouten.push({ rij: -1, kolom: lijst[i].kolom, tekst: lijst[i].tekst, melding: u.melding, ref: lijst[i].ref });
    });
  }
  return { goed, fouten };
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

export const CSV_KOPPEN = ["Id", "Onderdeel", "Soort", "Naam", "Eenheid", "Prijs", "Prijs van", "Prijs tot", "Btw", "Zichtbaar", "Vervangt hoeveelheid", "Werktempo"] as const;

const prijsTekst = (t: string) => {
  const r = parseStreng(t, { soort: "bedrag" });
  return r.ok ? r.waarde.toFixed(2).replace(".", ",") : t;
};

// Alle rijen (onafhankelijk van filters) als CSV met ; en BOM, zodat Excel NL het goed opent.
export function exporteerCsv(producten: ProductMetRelaties[], btw: string, rijenVan: (p: ProductMetRelaties) => TabelRij[]): string {
  const regels: string[][] = [[...CSV_KOPPEN]];
  for (const p of producten) {
    for (const r of rijenVan(p)) {
      if (r.soort === "groep") continue;
      const id = r.ref?.soort === "onderdeel" ? p.id : (r.ref?.sleutel ?? "");
      const w = r.waarden;
      regels.push([
        id,
        p.naam,
        r.typeFilter === "onderdeel" ? TYPE_LABEL.onderdeel : r.typeFilter === "materiaal" ? TYPE_LABEL.materiaal : r.typeFilter === "toeslag" ? TYPE_LABEL.toeslag : TYPE_LABEL.extra,
        w.naam,
        w.eenheid,
        w.prijs ? prijsTekst(w.prijs) : "",
        w.prijsMin ? prijsTekst(w.prijsMin) : "",
        w.prijsMax ? prijsTekst(w.prijsMax) : "",
        btw,
        w.actief,
        w.vervangt,
        w.tempo,
      ]);
    }
  }
  return "\uFEFF" + Papa.unparse(regels, { delimiter: ";", newline: "\r\n" });
}

export type ImportRegel = { regel: number; onderdeel: string; naam: string; soort: "nieuw" | "gewijzigd"; velden: string[] };
export type ImportFout = { regel: number; melding: string };
export type ImportPlan = {
  nieuw: ImportRegel[];
  gewijzigd: ImportRegel[];
  ongewijzigd: number;
  fouten: ImportFout[];
  // Voor toepassen
  edits: CelEdit[];
  nieuweRijen: { regel: number; productId: string; groep: "materialen" | "extras"; edits: Omit<CelEdit, "ref">[]; altijd: boolean }[];
};

const SOORTEN: Record<string, "onderdeel" | "materiaal" | "extra" | "toeslag"> = { onderdeel: "onderdeel", materiaal: "materiaal", "extra optie": "extra", "extra vraag": "extra", extra: "extra", toeslag: "toeslag" };

// Leest een CSV- of sheet-matrix (eerste regel = koppen) en bepaalt wat er nieuw/gewijzigd/fout is, zonder iets toe te passen.
export function maakImportPlan(producten: ProductMetRelaties[], toolId: string, matrix: string[][], huidig: (p: ProductMetRelaties) => TabelRij[]): ImportPlan {
  const plan: ImportPlan = { nieuw: [], gewijzigd: [], ongewijzigd: 0, fouten: [], edits: [], nieuweRijen: [] };
  const koppen = (matrix[0] ?? []).map((k) => k.trim().toLowerCase());
  const kol = (naam: string) => koppen.indexOf(naam.toLowerCase());
  const idx = { id: kol("id"), onderdeel: kol("onderdeel"), soort: kol("soort"), naam: kol("naam"), eenheid: kol("eenheid"), prijs: kol("prijs"), prijsMin: kol("prijs van"), prijsMax: kol("prijs tot"), actief: kol("zichtbaar"), vervangt: kol("vervangt hoeveelheid"), tempo: kol("werktempo") };
  if (idx.naam < 0 || (idx.onderdeel < 0 && idx.id < 0)) {
    plan.fouten.push({ regel: 1, melding: "Dit bestand heeft geen kolommen “Onderdeel” en “Naam”. Exporteer eerst de tabel en pas dat bestand aan." });
    return plan;
  }
  const cel = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");

  const perSleutel = new Map<string, { p: ProductMetRelaties; rij: TabelRij }>();
  const perNaam = new Map<string, ProductMetRelaties>();
  for (const p of producten) {
    perNaam.set(p.naam.trim().toLowerCase(), p);
    for (const r of huidig(p)) if (r.ref) perSleutel.set(r.ref.soort === "onderdeel" ? p.id : (r.ref.sleutel ?? ""), { p, rij: r });
  }

  for (let i = 1; i < matrix.length; i++) {
    const r = matrix[i];
    if (r.every((c) => c.trim() === "")) continue;
    const regel = i + 1;
    const id = cel(r, idx.id);
    const gevonden = id ? perSleutel.get(id) : undefined;
    const velden: [Kolom, string, boolean][] = [
      ["naam", cel(r, idx.naam), idx.naam >= 0],
      ["eenheid", cel(r, idx.eenheid), idx.eenheid >= 0],
      ["prijs", cel(r, idx.prijs), idx.prijs >= 0],
      ["prijsMin", cel(r, idx.prijsMin), idx.prijsMin >= 0],
      ["prijsMax", cel(r, idx.prijsMax), idx.prijsMax >= 0],
      ["actief", cel(r, idx.actief), idx.actief >= 0],
      ["vervangt", cel(r, idx.vervangt), idx.vervangt >= 0],
      ["tempo", cel(r, idx.tempo), idx.tempo >= 0],
    ];

    if (gevonden) {
      const { p, rij } = gevonden;
      const edits: CelEdit[] = [];
      const namen: string[] = [];
      for (const [k, tekst, aanwezig] of velden) {
        if (!aanwezig || !rij.bewerkbaar.includes(k)) continue;
        if (gelijk(k, rij.waarden[k], tekst)) continue;
        edits.push({ ref: rij.ref!, kolom: k, tekst });
        namen.push(KOLOMMEN.find((x) => x.key === k)!.label.toLowerCase());
      }
      if (edits.length === 0) {
        plan.ongewijzigd++;
        continue;
      }
      const test = pasWijzigingenToe(p, toolId, edits);
      let ok = true;
      test.uitkomsten.forEach((u, j) => {
        if (!u.ok) {
          ok = false;
          plan.fouten.push({ regel, melding: `${KOLOMMEN.find((x) => x.key === edits[j].kolom)!.label}: ${u.melding}` });
        }
      });
      if (!ok) continue;
      plan.edits.push(...edits);
      plan.gewijzigd.push({ regel, onderdeel: p.naam, naam: rij.waarden.naam, soort: "gewijzigd", velden: namen });
      continue;
    }

    // Geen (bekende) id: een nieuwe regel in een bestaand onderdeel.
    const onderdeelNaam = cel(r, idx.onderdeel);
    const p = perNaam.get(onderdeelNaam.toLowerCase());
    const soort = SOORTEN[cel(r, idx.soort).toLowerCase()];
    if (!p) {
      plan.fouten.push({ regel, melding: onderdeelNaam ? `Het onderdeel “${onderdeelNaam}” bestaat niet. Maak het eerst aan in de editor.` : "Geen onderdeel opgegeven." });
      continue;
    }
    if (soort !== "materiaal" && soort !== "extra" && soort !== "toeslag") {
      plan.fouten.push({ regel, melding: soort === "onderdeel" ? "Een nieuw onderdeel maak je aan in de editor." : "Kies bij Soort: Materiaal, Extra optie of Toeslag." });
      continue;
    }
    const groep = soort === "materiaal" ? "materialen" : "extras";
    const edits = velden.filter(([k, , aanwezig]) => aanwezig && (k !== "eenheid" || soort !== "materiaal") && (k !== "vervangt" || groep === "extras") && (k !== "tempo" || groep === "materialen")).map(([kolom, tekst]) => ({ kolom, tekst }));
    // Testen op een tijdelijk product met de nieuwe rij.
    const tmp = voegRijToe(p, toolId, groep);
    if ("fout" in tmp) {
      plan.fouten.push({ regel, melding: tmp.fout });
      continue;
    }
    const test = pasWijzigingenToe(tmp.product, toolId, edits.map((e) => ({ ...e, ref: tmp.ref })));
    let ok = true;
    test.uitkomsten.forEach((u, j) => {
      if (!u.ok) {
        ok = false;
        plan.fouten.push({ regel, melding: `${KOLOMMEN.find((x) => x.key === edits[j].kolom)!.label}: ${u.melding}` });
      }
    });
    if (!ok) continue;
    plan.nieuweRijen.push({ regel, productId: p.id, groep, edits, altijd: soort === "toeslag" });
    plan.nieuw.push({ regel, onderdeel: p.naam, naam: cel(r, idx.naam), soort: "nieuw", velden: [] });
  }
  return plan;
}

function gelijk(k: Kolom, huidig: string, nieuw: string): boolean {
  if (k === "prijs" || k === "prijsMin" || k === "prijsMax" || k === "vervangt" || k === "tempo") {
    const a = parseStreng(huidig, { soort: "getal" });
    const b = parseStreng(nieuw, { soort: "getal" });
    if (!huidig.trim() && !nieuw.trim()) return true;
    return a.ok && b.ok && Math.abs(a.waarde - b.waarde) < 0.005;
  }
  if (k === "actief") return leesJaNee(huidig) === leesJaNee(nieuw);
  return huidig.trim().toLowerCase() === nieuw.trim().toLowerCase();
}

// Past een geldig importplan toe op de producten. Geeft alleen de gewijzigde producten terug.
export function pasImportToe(producten: ProductMetRelaties[], toolId: string, plan: ImportPlan): Map<string, ProductMetRelaties> {
  const uit = new Map<string, ProductMetRelaties>();
  const huidig = (id: string) => uit.get(id) ?? producten.find((p) => p.id === id);

  // Eerst bestaande rijen wijzigen, daarna nieuwe rijen toevoegen (die hebben nog geen vaste id).
  const perProduct = new Map<string, CelEdit[]>();
  for (const e of plan.edits) perProduct.set(e.ref.productId, [...(perProduct.get(e.ref.productId) ?? []), e]);
  for (const [pid, edits] of perProduct) {
    const p = huidig(pid);
    if (!p) continue;
    const r = pasWijzigingenToe(p, toolId, edits);
    if (r.gewijzigd) uit.set(pid, r.product);
  }
  for (const n of plan.nieuweRijen) {
    const p = huidig(n.productId);
    if (!p) continue;
    const m = voegRijToe(p, toolId, n.groep);
    if ("fout" in m) continue;
    const edits: CelEdit[] = n.edits.map((e) => ({ ...e, ref: m.ref }));
    if (n.altijd) edits.push({ ref: m.ref, kolom: "type", tekst: "Toeslag" });
    const r = pasWijzigingenToe(m.product, toolId, edits);
    uit.set(n.productId, r.product);
  }
  return uit;
}

