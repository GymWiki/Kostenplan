import { formatGetalInvoer, parseBedrag, parseGetal as parseStreng } from "@/app/lib/getal";
import {
  bouwPreviewProduct,
  draftVanProduct,
  kortEenheid,
  legeExtra,
  legeRij,
  MAX_MATERIAALPRIJS,
  MAX_VERVANGT,
  MAX_WERKTEMPO,
  METHODE_OPTIES,
  methodeVanProduct,
  type ExtraRij,
  type MateriaalRij,
  type Methode,
  type ProductMetRelaties,
  type WerkzaamheidDraft,
} from "@/app/lib/werkzaamheid";

// Pure kern van de tabelmodus: hoe onderdelen, materialen en extra's als rijen met cellen worden getoond, en hoe een celwijziging
// in dezelfde draft/preview-keten terechtkomt als het bewerkpaneel. Geen React, geen netwerk: volledig unit-testbaar.

export type Kolom = "naam" | "type" | "eenheid" | "prijs" | "prijsMin" | "prijsMax" | "btw" | "actief" | "vervangt" | "tempo";

export const KOLOMMEN: { key: Kolom; label: string; breedte: number; standaard: boolean; rechts?: boolean }[] = [
  { key: "naam", label: "Naam", breedte: 280, standaard: true },
  { key: "type", label: "Type", breedte: 130, standaard: true },
  { key: "eenheid", label: "Eenheid", breedte: 150, standaard: true },
  { key: "prijs", label: "Prijs", breedte: 110, standaard: true, rechts: true },
  { key: "prijsMin", label: "Prijs van", breedte: 100, standaard: false, rechts: true },
  { key: "prijsMax", label: "Prijs tot", breedte: 100, standaard: false, rechts: true },
  { key: "btw", label: "Btw", breedte: 70, standaard: true, rechts: true },
  { key: "actief", label: "Zichtbaar", breedte: 90, standaard: true },
  { key: "vervangt", label: "Vervangt hoeveelheid", breedte: 150, standaard: false, rechts: true },
  { key: "tempo", label: "Werktempo", breedte: 110, standaard: false, rechts: true },
];

export type RijSoort = "onderdeel" | "materiaal" | "extra";
export type RijRef = { soort: RijSoort; productId: string; sleutel?: string };
export type GroepSoort = "materialen" | "extras";

export const refSleutel = (r: RijRef) => (r.soort === "onderdeel" ? `p:${r.productId}` : `${r.soort === "materiaal" ? "m" : "e"}:${r.productId}:${r.sleutel}`);
export const groepSleutel = (productId: string, g: GroepSoort) => `g:${productId}:${g}`;

export const TYPE_LABEL = { onderdeel: "Onderdeel", materiaal: "Materiaal", extra: "Extra optie", toeslag: "Toeslag" } as const;
export type TypeFilter = "materiaal" | "extra" | "toeslag" | "onderdeel";

export type TabelRij = {
  key: string;
  soort: RijSoort | "groep";
  ref?: RijRef;
  productId: string;
  groep?: GroepSoort;
  diepte: 0 | 1 | 2;
  // Alleen voor kop-rijen (onderdeel, groep): aantal rijen eronder.
  aantal?: number;
  ingeklapt?: boolean;
  waarden: Record<Kolom, string>;
  bewerkbaar: Kolom[];
  actief: boolean;
  prijsOntbreekt: boolean;
  typeFilter: TypeFilter;
  // Positie in de volledige (ongefilterde) lijst van de groep; voor slepen.
  index?: number;
};

const LEEG: Record<Kolom, string> = { naam: "", type: "", eenheid: "", prijs: "", prijsMin: "", prijsMax: "", btw: "", actief: "", vervangt: "", tempo: "" };

export const JA = "Ja";
export const NEE = "Nee";

export function eenheidsLabel(methode: Methode | null, eenheid: string): string {
  if (!methode) return kortEenheid(eenheid);
  return METHODE_OPTIES.find((o) => o.value === methode)!.label;
}

export function extraEenheidLabel(type: ExtraRij["type"], productEenheid: string): string {
  return type === "PER_STUK" ? "per stuk" : `per ${kortEenheid(productEenheid)}`;
}

export function extraEenheidOpties(productEenheid: string): { label: string; type: ExtraRij["type"] }[] {
  return [
    { label: "per stuk", type: "PER_STUK" },
    { label: `per ${kortEenheid(productEenheid)}`, type: "PER_EENHEID" },
  ];
}

// ---------------------------------------------------------------------------
// Rijen bouwen
// ---------------------------------------------------------------------------

export type Weergave = {
  ingeklapt: ReadonlySet<string>;
  zoek: string;
  onderdeel: string | null;
  type: TypeFilter | null;
  zichtbaar: "alle" | "ja" | "nee";
  prijsOntbreekt: boolean;
  sorteer: { kolom: Kolom; richting: "oplopend" | "aflopend" } | null;
  btw: string;
  // Weergave: geen aparte kopregel "Materiaal" per onderdeel, en op de onderdeelregel een samengevat prijsbereik.
  plat?: boolean;
};

export const STANDAARD_WEERGAVE: Weergave = {
  ingeklapt: new Set(),
  zoek: "",
  onderdeel: null,
  type: null,
  zichtbaar: "alle",
  prijsOntbreekt: false,
  sorteer: null,
  btw: "",
};

export const heeftFilters = (w: Weergave) => w.zoek.trim() !== "" || w.onderdeel !== null || w.type !== null || w.zichtbaar !== "alle" || w.prijsOntbreekt;

const prijsLeeg = (tekst: string) => {
  const r = parseStreng(tekst, { soort: "bedrag" });
  return !r.ok || r.waarde === 0;
};

function onderdeelRij(p: ProductMetRelaties, d: WerkzaamheidDraft, btw: string): TabelRij {
  const methode = methodeVanProduct(p);
  return {
    key: `p:${p.id}`,
    soort: "onderdeel",
    ref: { soort: "onderdeel", productId: p.id },
    productId: p.id,
    diepte: 0,
    waarden: { ...LEEG, naam: p.naam, type: TYPE_LABEL.onderdeel, eenheid: eenheidsLabel(methode, p.eenheid), btw, actief: p.actief ? JA : NEE, tempo: d.productiviteit },
    bewerkbaar: methode ? ["naam", "eenheid", "actief", "tempo"] : ["naam", "actief", "tempo"],
    actief: p.actief,
    prijsOntbreekt: false,
    typeFilter: "onderdeel",
  };
}

function materiaalRij(p: ProductMetRelaties, d: WerkzaamheidDraft, r: MateriaalRij, index: number, btw: string): TabelRij {
  const actief = r.actief ?? true;
  const bewerkbaar: Kolom[] = ["naam", "actief"];
  bewerkbaar.push(...(d.bandbreedte ? (["prijsMin", "prijsMax"] as Kolom[]) : (["prijs"] as Kolom[])));
  if (d.werktempoPerMateriaal) bewerkbaar.push("tempo");
  return {
    key: refSleutel({ soort: "materiaal", productId: p.id, sleutel: r.sleutel }),
    soort: "materiaal",
    ref: { soort: "materiaal", productId: p.id, sleutel: r.sleutel },
    productId: p.id,
    diepte: 2,
    index,
    waarden: {
      ...LEEG,
      naam: r.naam,
      type: TYPE_LABEL.materiaal,
      eenheid: `per ${kortEenheid(p.eenheid)}`,
      prijs: d.bandbreedte ? r.prijsMin : r.prijs,
      prijsMin: d.bandbreedte ? r.prijsMin : "",
      prijsMax: d.bandbreedte ? r.prijsMax : "",
      btw,
      actief: actief ? JA : NEE,
      tempo: d.werktempoPerMateriaal ? r.productiviteitOverride : "",
    },
    bewerkbaar,
    actief,
    prijsOntbreekt: d.bandbreedte ? prijsLeeg(r.prijsMin) && prijsLeeg(r.prijsMax) : prijsLeeg(r.prijs),
    typeFilter: "materiaal",
  };
}

function extraRij(p: ProductMetRelaties, e: ExtraRij, index: number, btw: string): TabelRij {
  const actief = e.actief ?? true;
  return {
    key: refSleutel({ soort: "extra", productId: p.id, sleutel: e.sleutel }),
    soort: "extra",
    ref: { soort: "extra", productId: p.id, sleutel: e.sleutel },
    productId: p.id,
    diepte: 2,
    index,
    waarden: {
      ...LEEG,
      naam: e.naam,
      type: e.altijd ? TYPE_LABEL.toeslag : TYPE_LABEL.extra,
      eenheid: extraEenheidLabel(e.type, p.eenheid),
      prijs: e.prijs,
      btw,
      actief: actief ? JA : NEE,
      vervangt: e.vervangt ?? "",
    },
    bewerkbaar: ["naam", "type", "eenheid", "prijs", "actief", "vervangt"],
    actief,
    prijsOntbreekt: prijsLeeg(e.prijs),
    typeFilter: e.altijd ? "toeslag" : "extra",
  };
}

const vergelijk = (a: string, b: string, kolom: Kolom) => {
  const numeriek = kolom === "prijs" || kolom === "prijsMin" || kolom === "prijsMax" || kolom === "vervangt" || kolom === "tempo";
  if (numeriek) {
    const x = parseStreng(a, { soort: "getal" });
    const y = parseStreng(b, { soort: "getal" });
    const n = (r: typeof x) => (r.ok ? r.waarde : -Infinity);
    return n(x) - n(y);
  }
  return a.localeCompare(b, "nl", { sensitivity: "base", numeric: true });
};

const euroKort = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Laagste en hoogste prijs van de zichtbare materialen, voor op de onderdeelregel ("€ 25,50 – € 40,00"). Leeg als er geen prijzen zijn.
function prijsBereik(materialen: TabelRij[]): string {
  const prijzen: number[] = [];
  for (const m of materialen) {
    if (!m.actief) continue;
    const r = parseStreng(m.waarden.prijs, { soort: "bedrag" });
    if (r.ok && r.waarde > 0) prijzen.push(r.waarde);
  }
  if (prijzen.length === 0) return "";
  const min = Math.min(...prijzen);
  const max = Math.max(...prijzen);
  const kaal = (n: number) => euroKort.format(n).replace("€", "").trim();
  return min === max ? euroKort.format(min) : `${kaal(min)} – ${kaal(max)}`;
}

// Alle (zichtbare) rijen onder elkaar, met inklappen, zoeken, filteren en sorteren toegepast. Een onderdeel of groep zonder
// zichtbare rijen eronder verdwijnt zodra er een filter actief is.
export function bouwRijen(producten: ProductMetRelaties[], w: Weergave): TabelRij[] {
  const uit: TabelRij[] = [];
  const zoek = w.zoek.trim().toLowerCase();
  const leafFilter = zoek !== "" || w.type !== null || w.zichtbaar !== "alle" || w.prijsOntbreekt;
  const btw = w.btw;

  const lijst = w.sorteer?.kolom === "naam" ? [...producten].sort((a, b) => vergelijk(a.naam, b.naam, "naam") * (w.sorteer!.richting === "oplopend" ? 1 : -1)) : producten;

  for (const p of lijst) {
    if (w.onderdeel && p.id !== w.onderdeel) continue;
    const d = draftVanProduct(p);
    const kop = onderdeelRij(p, d, btw);
    const kopMatch = zoek !== "" && p.naam.toLowerCase().includes(zoek);

    const pas = (r: TabelRij) => {
      if (w.type && r.typeFilter !== w.type) return false;
      if (w.zichtbaar === "ja" && !r.actief) return false;
      if (w.zichtbaar === "nee" && r.actief) return false;
      if (w.prijsOntbreekt && !r.prijsOntbreekt) return false;
      if (zoek !== "" && !kopMatch && !r.waarden.naam.toLowerCase().includes(zoek)) return false;
      return true;
    };
    const sorteer = (rijen: TabelRij[]) => {
      if (!w.sorteer) return rijen;
      const s = w.sorteer;
      return [...rijen].sort((a, b) => vergelijk(a.waarden[s.kolom], b.waarden[s.kolom], s.kolom) * (s.richting === "oplopend" ? 1 : -1));
    };

    const materialen = (d.materialen ?? []).map((r, i) => materiaalRij(p, d, r, i, btw));
    const extras = (d.extras ?? []).map((e, i) => extraRij(p, e, i, btw));
    const zichtMat = sorteer(materialen.filter(pas));
    const zichtExt = sorteer(extras.filter(pas));

    // Alleen type "Onderdeel" filtert de onderdelen zelf; de rest filtert de rijen eronder.
    if (w.type === "onderdeel") {
      if (zoek !== "" && !kopMatch) continue;
      if (w.zichtbaar === "ja" && !p.actief) continue;
      if (w.zichtbaar === "nee" && p.actief) continue;
      uit.push({ ...kop, aantal: materialen.length + extras.length, ingeklapt: true });
      continue;
    }
    if (leafFilter && zichtMat.length === 0 && zichtExt.length === 0 && !(kopMatch && w.type === null && w.zichtbaar === "alle" && !w.prijsOntbreekt)) continue;

    const ingeklapt = !leafFilter && w.ingeklapt.has(kop.key);
    const samenvatting = w.plat ? prijsBereik(materialen) : "";
    uit.push({ ...kop, waarden: { ...kop.waarden, prijs: samenvatting }, aantal: materialen.length + extras.length, ingeklapt });
    if (ingeklapt) continue;

    const groepen: [GroepSoort, string, TabelRij[], number][] = [
      ["materialen", "Materiaal", zichtMat, materialen.length],
      ["extras", "Extra vragen en toeslagen", zichtExt, extras.length],
    ];
    for (const [g, naam, rijen, totaal] of groepen) {
      if (leafFilter && rijen.length === 0) continue;
      if (!leafFilter && totaal === 0 && g === "extras") continue;
      if (w.plat) {
        uit.push(...rijen);
        continue;
      }
      const sl = groepSleutel(p.id, g);
      const dicht = !leafFilter && w.ingeklapt.has(sl);
      uit.push({
        key: sl,
        soort: "groep",
        productId: p.id,
        groep: g,
        diepte: 1,
        aantal: totaal,
        ingeklapt: dicht,
        waarden: { ...LEEG, naam },
        bewerkbaar: [],
        actief: true,
        prijsOntbreekt: false,
        typeFilter: "materiaal",
      });
      if (!dicht) uit.push(...rijen);
    }
  }
  return uit;
}

// ---------------------------------------------------------------------------
// Cellen schrijven
// ---------------------------------------------------------------------------

export type CelEdit = { ref: RijRef; kolom: Kolom; tekst: string };
export type CelUitkomst = { ok: true } | { ok: false; melding: string };

const MAX_NAAM = 120;
const METHODE_ALIAS: Record<string, Methode> = { m: "METER", meter: "METER", m1: "METER", "m²": "M2", m2: "M2", "m³": "M3", m3: "M3", bezoek: "BEZOEK", bezoeken: "BEZOEK", stuk: "STUK", stuks: "STUK", "lengte x breedte": "LENGTE_BREEDTE", "lengte en breedte": "LENGTE_BREEDTE" };

// De uitkomst van het toepassen van een reeks wijzigingen op één onderdeel.
export type ProductUitkomst = {
  product: ProductMetRelaties;
  draft: WerkzaamheidDraft;
  uitkomsten: CelUitkomst[];
  gewijzigd: boolean;
};

const norm = (t: string) => t.trim().toLowerCase().replace(/\s+/g, " ");

export function leesJaNee(tekst: string): boolean | null {
  const t = norm(tekst);
  if (["ja", "j", "true", "waar", "aan", "1", "x", "✓", "zichtbaar", "actief"].includes(t)) return true;
  if (["nee", "n", "false", "onwaar", "uit", "0", "", "verborgen", "inactief"].includes(t)) return false;
  return null;
}

type Prijs = { ok: true; tekst: string } | { ok: false; melding: string };
export function leesPrijs(tekst: string): Prijs {
  const r = parseBedrag(tekst, { minCenten: 0, maxCenten: MAX_MATERIAALPRIJS * 100 });
  if (!r.ok) {
    if (/^\s*-/.test(tekst)) return { ok: false, melding: "Een prijs onder nul kan niet. Vul 0 of meer in." };
    return { ok: false, melding: r.fout };
  }
  return { ok: true, tekst: formatGetalInvoer(r.centen / 100) };
}

function leesGetalCel(tekst: string, max: number, leegToegestaan: boolean): { ok: true; tekst: string } | { ok: false; melding: string } {
  if (tekst.trim() === "") return leegToegestaan ? { ok: true, tekst: "" } : { ok: false, melding: "Vul een getal in." };
  const r = parseStreng(tekst, { soort: "getal", min: 0, max });
  if (!r.ok) return { ok: false, melding: r.fout };
  return { ok: true, tekst: r.waarde === 0 && leegToegestaan ? "" : formatGetalInvoer(r.waarde) };
}

// Past een reeks celwijzigingen van één onderdeel toe op de draft. Ongeldige wijzigingen worden overgeslagen en komen met een melding
// terug; alleen geldige waarden komen in het product (en dus ooit in de database).
export function pasWijzigingenToe(product: ProductMetRelaties, toolId: string, edits: CelEdit[]): ProductUitkomst {
  let draft = draftVanProduct(product);
  let actiefProduct = product.actief;
  const uitkomsten: CelUitkomst[] = [];
  const methode = methodeVanProduct(product);

  const mat = (sleutel: string | undefined) => draft.materialen.findIndex((m) => m.sleutel === sleutel);
  const ext = (sleutel: string | undefined) => (draft.extras ?? []).findIndex((m) => m.sleutel === sleutel);
  const zetMat = (i: number, patch: Partial<MateriaalRij>) => (draft = { ...draft, materialen: draft.materialen.map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const zetExt = (i: number, patch: Partial<ExtraRij>) => (draft = { ...draft, extras: (draft.extras ?? []).map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const fout = (melding: string): CelUitkomst => ({ ok: false, melding });
  const goed: CelUitkomst = { ok: true };
  let gewijzigd = false;

  for (const { ref, kolom, tekst } of edits) {
    let u: CelUitkomst;
    const t = tekst.trim();
    if (ref.soort === "onderdeel") {
      switch (kolom) {
        case "naam":
          if (t === "") u = fout("Geef het onderdeel een naam.");
          else if (t.length > MAX_NAAM) u = fout(`De naam is te lang (maximaal ${MAX_NAAM} tekens).`);
          else { draft = { ...draft, naam: t }; u = goed; }
          break;
        case "eenheid": {
          if (!methode) u = fout("Dit onderdeel heeft een eigen instelling. Pas de eenheid aan in de editor.");
          else {
            const o = METHODE_OPTIES.find((x) => norm(x.label) === norm(t) || x.value.toLowerCase() === norm(t) || (METHODE_ALIAS[norm(t)] ?? null) === x.value);
            if (!o) u = fout(`Onbekende eenheid. Kies uit: ${METHODE_OPTIES.map((x) => x.label.toLowerCase()).join(", ")}.`);
            else { draft = { ...draft, methode: o.value }; u = goed; }
          }
          break;
        }
        case "tempo": {
          const r = leesGetalCel(tekst, MAX_WERKTEMPO, true);
          if (!r.ok) u = fout(r.melding);
          else { draft = { ...draft, productiviteit: r.tekst }; u = goed; }
          break;
        }
        case "actief": {
          const v = leesJaNee(tekst);
          if (v === null) u = fout("Kies Ja of Nee.");
          else { actiefProduct = v; u = goed; }
          break;
        }
        default:
          u = fout("Deze kolom is hier niet te bewerken.");
      }
    } else if (ref.soort === "materiaal") {
      const i = mat(ref.sleutel);
      if (i < 0) u = fout("Dit materiaal bestaat niet meer.");
      else
        switch (kolom) {
          case "naam":
            if (t === "") u = fout("Geef het materiaal een naam.");
            else if (t.length > MAX_NAAM) u = fout(`De naam is te lang (maximaal ${MAX_NAAM} tekens).`);
            else { zetMat(i, { naam: t }); u = goed; }
            break;
          case "prijs":
          case "prijsMin":
          case "prijsMax": {
            const r = leesPrijs(tekst);
            if (!r.ok) u = fout(r.melding);
            else if (kolom === "prijs") {
              if (draft.bandbreedte) u = fout("Dit onderdeel rekent met een bandbreedte. Pas de prijs van en tot aan.");
              else { zetMat(i, { prijs: r.tekst, prijsMin: r.tekst, prijsMax: r.tekst }); u = goed; }
            } else if (!draft.bandbreedte) u = fout("Bandbreedte staat uit voor dit onderdeel. Pas de gewone prijs aan.");
            else {
              const nieuw = { ...draft.materialen[i], [kolom]: r.tekst };
              const min = parseStreng(nieuw.prijsMin, { soort: "bedrag" });
              const max = parseStreng(nieuw.prijsMax, { soort: "bedrag" });
              if (min.ok && max.ok && min.waarde > max.waarde) u = fout("De hoogste prijs moet hoger zijn dan de laagste.");
              else { zetMat(i, { [kolom]: r.tekst }); u = goed; }
            }
            break;
          }
          case "tempo": {
            if (!draft.werktempoPerMateriaal) u = fout("Werktempo per materiaal staat uit voor dit onderdeel.");
            else {
              const r = leesGetalCel(tekst, MAX_WERKTEMPO, true);
              if (!r.ok) u = fout(r.melding);
              else { zetMat(i, { productiviteitOverride: r.tekst }); u = goed; }
            }
            break;
          }
          case "actief": {
            const v = leesJaNee(tekst);
            if (v === null) u = fout("Kies Ja of Nee.");
            else { zetMat(i, { actief: v }); u = goed; }
            break;
          }
          default:
            u = fout("Deze kolom is hier niet te bewerken.");
        }
    } else {
      const i = ext(ref.sleutel);
      if (i < 0) u = fout("Deze optie bestaat niet meer.");
      else
        switch (kolom) {
          case "naam":
            if (t === "") u = fout("Geef de optie een naam.");
            else if (t.length > MAX_NAAM) u = fout(`De naam is te lang (maximaal ${MAX_NAAM} tekens).`);
            else { zetExt(i, { naam: t }); u = goed; }
            break;
          case "prijs": {
            const r = leesPrijs(tekst);
            if (!r.ok) u = fout(r.melding);
            else { zetExt(i, { prijs: r.tekst }); u = goed; }
            break;
          }
          case "type": {
            const n = norm(t);
            if (n === "toeslag") { zetExt(i, { altijd: true }); u = goed; }
            else if (n === "extra optie" || n === "extra vraag" || n === "extra") { zetExt(i, { altijd: false }); u = goed; }
            else u = fout("Kies Extra optie of Toeslag.");
            break;
          }
          case "eenheid": {
            const o = extraEenheidOpties(product.eenheid).find((x) => norm(x.label) === norm(t) || (norm(t) === "per eenheid" && x.type === "PER_EENHEID"));
            if (!o) u = fout(`Onbekende eenheid. Kies uit: ${extraEenheidOpties(product.eenheid).map((x) => x.label).join(", ")}.`);
            else { zetExt(i, { type: o.type }); u = goed; }
            break;
          }
          case "vervangt": {
            const r = leesGetalCel(tekst, MAX_VERVANGT, true);
            if (!r.ok) u = fout(r.melding);
            else { zetExt(i, { vervangt: r.tekst }); u = goed; }
            break;
          }
          case "actief": {
            const v = leesJaNee(tekst);
            if (v === null) u = fout("Kies Ja of Nee.");
            else { zetExt(i, { actief: v }); u = goed; }
            break;
          }
          default:
            u = fout("Deze kolom is hier niet te bewerken.");
        }
    }
    if (u.ok) gewijzigd = true;
    uitkomsten.push(u);
  }

  if (!gewijzigd) return { product, draft, uitkomsten, gewijzigd: false };
  return { product: productVanDraft(product, toolId, draft, actiefProduct), draft, uitkomsten, gewijzigd: true };
}

// Draft → product voor de state, inclusief verborgen rijen (die horen in de state te blijven) en het zichtbaar-vinkje van het onderdeel.
export function productVanDraft(origineel: ProductMetRelaties, toolId: string, draft: WerkzaamheidDraft, actief: boolean): ProductMetRelaties {
  const p = bouwPreviewProduct({ toolId, draft, origineel, inclusiefInactief: true });
  return { ...p, actief };
}

// Een nieuwe rij in een onderdeel. Krijgt meteen een naam en prijs 0 zodat het onderdeel opslaanbaar blijft; de gebruiker past dat aan.
export function voegRijToe(product: ProductMetRelaties, toolId: string, groep: GroepSoort, naNr?: string): { product: ProductMetRelaties; ref: RijRef } | { fout: string } {
  const draft = draftVanProduct(product);
  if (groep === "materialen") {
    if (draft.materialen.length >= 50) return { fout: "Een onderdeel kan maximaal 50 materialen hebben." };
    const rij: MateriaalRij = { ...legeRij(), naam: "Nieuw materiaal", prijs: "0", prijsMin: "0", prijsMax: "0", actief: true };
    const materialen = invoegen(draft.materialen, rij, naNr);
    const nieuw = { ...draft, materialen };
    return { product: productVanDraft(product, toolId, nieuw, product.actief), ref: { soort: "materiaal", productId: product.id, sleutel: voorbeeldSleutel(rij.sleutel) } };
  }
  const extras = draft.extras ?? [];
  if (extras.length >= 50) return { fout: "Een onderdeel kan maximaal 50 extra's hebben." };
  const rij: ExtraRij = { ...legeExtra(false), naam: "Nieuwe optie", prijs: "0", actief: true };
  const nieuw = { ...draft, extras: invoegen(extras, rij, naNr) };
  return { product: productVanDraft(product, toolId, nieuw, product.actief), ref: { soort: "extra", productId: product.id, sleutel: voorbeeldSleutel(rij.sleutel, true) } };
}

// Na draft → product → draft heet een nieuwe rij "voorbeeld-<sleutel>" (de preview geeft nog niet-opgeslagen rijen die id).
const voorbeeldSleutel = (sleutel: string, extra = false) => `voorbeeld-${extra ? "extra-" : ""}${sleutel}`;

function invoegen<T extends { sleutel: string }>(lijst: T[], rij: T, na?: string): T[] {
  const i = na ? lijst.findIndex((x) => x.sleutel === na) : -1;
  if (i < 0) return [...lijst, rij];
  return [...lijst.slice(0, i + 1), rij, ...lijst.slice(i + 1)];
}

export function dupliceerRij(product: ProductMetRelaties, toolId: string, ref: RijRef): { product: ProductMetRelaties; ref: RijRef } | { fout: string } {
  const draft = draftVanProduct(product);
  if (ref.soort === "materiaal") {
    const bron = draft.materialen.find((m) => m.sleutel === ref.sleutel);
    if (!bron) return { fout: "Deze rij bestaat niet meer." };
    if (draft.materialen.length >= 50) return { fout: "Een onderdeel kan maximaal 50 materialen hebben." };
    const kopie: MateriaalRij = { ...legeRij(), ...bron, sleutel: legeRij().sleutel, id: undefined, naam: kopieNaam(bron.naam) };
    return { product: productVanDraft(product, toolId, { ...draft, materialen: invoegen(draft.materialen, kopie, bron.sleutel) }, product.actief), ref: { soort: "materiaal", productId: product.id, sleutel: voorbeeldSleutel(kopie.sleutel) } };
  }
  if (ref.soort === "extra") {
    const bron = (draft.extras ?? []).find((m) => m.sleutel === ref.sleutel);
    if (!bron) return { fout: "Deze rij bestaat niet meer." };
    if ((draft.extras ?? []).length >= 50) return { fout: "Een onderdeel kan maximaal 50 extra's hebben." };
    const kopie: ExtraRij = { ...bron, sleutel: legeExtra(false).sleutel, id: undefined, naam: kopieNaam(bron.naam) };
    return { product: productVanDraft(product, toolId, { ...draft, extras: invoegen(draft.extras ?? [], kopie, bron.sleutel) }, product.actief), ref: { soort: "extra", productId: product.id, sleutel: voorbeeldSleutel(kopie.sleutel, true) } };
  }
  return { fout: "Een onderdeel dupliceer je in de editor." };
}

const kopieNaam = (n: string) => (n.length > 110 ? n.slice(0, 110) : n) + " (kopie)";

// Verwijdert rijen uit een onderdeel. Een onderdeel moet minstens één materiaal houden (zie valideerDraft).
export function verwijderRijen(product: ProductMetRelaties, toolId: string, refs: RijRef[]): { product: ProductMetRelaties } | { fout: string } {
  const draft = draftVanProduct(product);
  const matWeg = new Set(refs.filter((r) => r.soort === "materiaal").map((r) => r.sleutel));
  const extWeg = new Set(refs.filter((r) => r.soort === "extra").map((r) => r.sleutel));
  const materialen = draft.materialen.filter((m) => !matWeg.has(m.sleutel));
  if (materialen.length === 0 && matWeg.size > 0) return { fout: `“${product.naam}” moet minstens één materiaal houden.` };
  const nieuw = { ...draft, materialen, extras: (draft.extras ?? []).filter((e) => !extWeg.has(e.sleutel)) };
  return { product: productVanDraft(product, toolId, nieuw, product.actief) };
}

// Verplaatst een rij binnen zijn groep (slepen of Alt+pijl).
export function verplaatsRij(product: ProductMetRelaties, toolId: string, ref: RijRef, naarIndex: number): { product: ProductMetRelaties } | null {
  const draft = draftVanProduct(product);
  const zet = <T extends { sleutel: string }>(lijst: T[]) => {
    const van = lijst.findIndex((x) => x.sleutel === ref.sleutel);
    if (van < 0 || naarIndex < 0 || naarIndex >= lijst.length || van === naarIndex) return null;
    const kopie = [...lijst];
    const [x] = kopie.splice(van, 1);
    kopie.splice(naarIndex, 0, x);
    return kopie;
  };
  if (ref.soort === "materiaal") {
    const n = zet(draft.materialen);
    return n ? { product: productVanDraft(product, toolId, { ...draft, materialen: n }, product.actief) } : null;
  }
  if (ref.soort === "extra") {
    const n = zet(draft.extras ?? []);
    return n ? { product: productVanDraft(product, toolId, { ...draft, extras: n }, product.actief) } : null;
  }
  return null;
}

// Na opslaan geeft de server echte id's voor rijen die nog "voorbeeld-…" heetten. Vervang ze in de huidige state, zodat een volgende
// opslag die rijen bijwerkt in plaats van opnieuw aan te maken.
export function remapIds(product: ProductMetRelaties, ids: Record<string, string>): ProductMetRelaties {
  const heeft = (id: string) => id in ids && ids[id] !== id;
  const mats = product.materiaalCategorieen[0]?.materialen ?? [];
  if (!mats.some((m) => heeft(m.id)) && !product.extraOpties.some((e) => heeft(e.id))) return product;
  return {
    ...product,
    materiaalCategorieen: product.materiaalCategorieen.map((c, i) => (i === 0 ? { ...c, materialen: c.materialen.map((m) => (heeft(m.id) ? { ...m, id: ids[m.id] } : m)) } : c)),
    extraOpties: product.extraOpties.map((e) => (heeft(e.id) ? { ...e, id: ids[e.id] } : e)),
  };
}
