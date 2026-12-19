import { formatGetalInvoer, parseGetal as parseStreng } from "@/app/lib/getal";
import { draftVanProduct, legeExtra, legeRij, type ExtraRij, type MateriaalRij, type ProductMetRelaties } from "@/app/lib/werkzaamheid";
import {
  pasWijzigingenToe,
  productVanDraft,
  refSleutel,
  verwijderRijen,
  type CelEdit,
  type Kolom,
  type RijRef,
} from "@/app/lib/tabel/model";

// Acties op meerdere geselecteerde rijen tegelijk. Alles gaat via dezelfde celwijzigingen als handmatig typen, zodat validatie en
// opslaan op één plek zitten. Het resultaat is een nieuwe set producten (alleen de gewijzigde), klaar voor één undo-stap.

export type BulkOp =
  | { soort: "prijsProcent"; procent: number }
  | { soort: "prijsBedrag"; bedrag: number }
  | { soort: "prijsZet"; bedrag: number }
  | { soort: "afronden"; stap: number }
  | { soort: "eenheid"; tekst: string }
  | { soort: "actief"; waarde: boolean }
  | { soort: "verwijder" }
  | { soort: "verplaats"; naarProductId: string };

export type BulkUitkomst = {
  producten: Map<string, ProductMetRelaties>; // alleen de gewijzigde
  rijen: number; // aantal rijen dat daadwerkelijk is aangepast
  overgeslagen: number;
  fouten: string[];
};

const rond2 = (n: number) => Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
export type PrijsOp = Extract<BulkOp, { soort: "prijsProcent" | "prijsBedrag" | "prijsZet" | "afronden" }>;
// De nieuwe prijs bij een bulkactie: afgerond op centen, nooit onder 0.
export function nieuwePrijs(op: PrijsOp, huidig: number): number {
  let nieuw: number;
  if (op.soort === "prijsProcent") nieuw = huidig * (1 + op.procent / 100);
  else if (op.soort === "prijsBedrag") nieuw = huidig + op.bedrag;
  else if (op.soort === "prijsZet") nieuw = op.bedrag;
  else nieuw = op.stap > 0 ? Math.round(huidig / op.stap) * op.stap : huidig;
  return Math.max(0, rond2(nieuw));
}

const getal = (t: string) => {
  const r = parseStreng(t, { soort: "bedrag" });
  return r.ok ? r.waarde : null;
};

export function bulkPas(alle: ProductMetRelaties[], toolId: string, refs: RijRef[], op: BulkOp): BulkUitkomst {
  const perId = new Map(alle.map((p) => [p.id, p]));
  const uit: BulkUitkomst = { producten: new Map(), rijen: 0, overgeslagen: 0, fouten: [] };
  const perProduct = new Map<string, RijRef[]>();
  for (const r of refs) perProduct.set(r.productId, [...(perProduct.get(r.productId) ?? []), r]);

  if (op.soort === "verplaats") return verplaats(perId, toolId, perProduct, op.naarProductId);

  for (const [pid, lijst] of perProduct) {
    const p = perId.get(pid);
    if (!p) continue;

    if (op.soort === "verwijder") {
      const r = verwijderRijen(p, toolId, lijst.filter((x) => x.soort !== "onderdeel"));
      if ("fout" in r) uit.fouten.push(r.fout);
      else {
        uit.producten.set(pid, r.product);
        uit.rijen += lijst.filter((x) => x.soort !== "onderdeel").length;
      }
      continue;
    }

    const draft = draftVanProduct(p);
    const edits: CelEdit[] = [];
    for (const ref of lijst) {
      if (op.soort === "actief") {
        edits.push({ ref, kolom: "actief", tekst: op.waarde ? "Ja" : "Nee" });
        continue;
      }
      if (op.soort === "eenheid") {
        // Onderdelen: methode; extra's: per stuk / per eenheid. Materialen hebben de eenheid van hun onderdeel.
        if (ref.soort === "materiaal") uit.overgeslagen++;
        else edits.push({ ref, kolom: "eenheid", tekst: op.tekst });
        continue;
      }
      if (ref.soort === "onderdeel") {
        uit.overgeslagen++;
        continue;
      }
      const rij: MateriaalRij | ExtraRij | undefined = ref.soort === "materiaal" ? draft.materialen.find((m) => m.sleutel === ref.sleutel) : (draft.extras ?? []).find((m) => m.sleutel === ref.sleutel);
      if (!rij) continue;
      const kolommen: Kolom[] = ref.soort === "materiaal" && draft.bandbreedte ? ["prijsMin", "prijsMax"] : ["prijs"];
      for (const k of kolommen) {
        const huidig = getal(k === "prijsMin" ? (rij as MateriaalRij).prijsMin : k === "prijsMax" ? (rij as MateriaalRij).prijsMax : rij.prijs);
        if (huidig === null) {
          uit.overgeslagen++;
          continue;
        }
        edits.push({ ref, kolom: k, tekst: formatGetalInvoer(nieuwePrijs(op, huidig)) });
      }
    }
    if (edits.length === 0) continue;
    // Bij een bandbreedte kunnen min en max tijdelijk botsen (eerst min omhoog): volgorde min→max→min is niet nodig omdat beide
    // met dezelfde factor schuiven; bij een vaste bedrag-stap blijft min ≤ max behouden.
    const r = pasWijzigingenToe(p, toolId, edits);
    const aantal = new Set<string>();
    r.uitkomsten.forEach((u, i) => {
      if (u.ok) aantal.add(refSleutel(edits[i].ref));
      else {
        uit.overgeslagen++;
        if (!uit.fouten.includes(u.melding)) uit.fouten.push(u.melding);
      }
    });
    if (r.gewijzigd) {
      uit.producten.set(pid, r.product);
      uit.rijen += aantal.size;
    }
  }
  return uit;
}

function verplaats(perId: Map<string, ProductMetRelaties>, toolId: string, perProduct: Map<string, RijRef[]>, naar: string): BulkUitkomst {
  const uit: BulkUitkomst = { producten: new Map(), rijen: 0, overgeslagen: 0, fouten: [] };
  const doel = perId.get(naar);
  if (!doel) {
    uit.fouten.push("Kies een onderdeel om naartoe te verplaatsen.");
    return uit;
  }
  let doelDraft = draftVanProduct(doel);
  let doelGewijzigd = false;
  for (const [pid, lijst] of perProduct) {
    if (pid === naar) {
      uit.overgeslagen += lijst.length;
      continue;
    }
    const p = perId.get(pid);
    if (!p) continue;
    const draft = draftVanProduct(p);
    const rijen = lijst.filter((r) => r.soort !== "onderdeel");
    const mats = rijen.filter((r) => r.soort === "materiaal").map((r) => draft.materialen.find((m) => m.sleutel === r.sleutel)).filter((m): m is MateriaalRij => !!m);
    const exts = rijen.filter((r) => r.soort === "extra").map((r) => (draft.extras ?? []).find((m) => m.sleutel === r.sleutel)).filter((m): m is ExtraRij => !!m);
    const weg = verwijderRijen(p, toolId, rijen);
    if ("fout" in weg) {
      uit.fouten.push(weg.fout);
      uit.overgeslagen += rijen.length;
      continue;
    }
    // Een bandbreedte of werktempo per materiaal hoort bij het onderdeel; de prijs komt als vaste prijs mee (het midden bij een bandbreedte).
    const nieuweMats = mats.map<MateriaalRij>((m) => {
      const prijs = draft.bandbreedte ? formatGetalInvoer(rond2(((getal(m.prijsMin) ?? 0) + (getal(m.prijsMax) ?? 0)) / 2)) : m.prijs;
      const bandbreedte = doelDraft.bandbreedte;
      return { ...m, sleutel: legeRij().sleutel, id: undefined, prijs, prijsMin: bandbreedte ? m.prijsMin : prijs, prijsMax: bandbreedte ? m.prijsMax : prijs, productiviteitOverride: doelDraft.werktempoPerMateriaal ? m.productiviteitOverride : "" };
    });
    const nieuweExts = exts.map<ExtraRij>((e) => ({ ...e, sleutel: legeExtra(false).sleutel, id: undefined }));
    if (doelDraft.materialen.length + nieuweMats.length > 50 || (doelDraft.extras ?? []).length + nieuweExts.length > 50) {
      uit.fouten.push(`“${doel.naam}” kan niet meer rijen bevatten (maximaal 50 materialen en 50 extra's).`);
      uit.overgeslagen += rijen.length;
      continue;
    }
    doelDraft = { ...doelDraft, materialen: [...doelDraft.materialen, ...nieuweMats], extras: [...(doelDraft.extras ?? []), ...nieuweExts] };
    doelGewijzigd = true;
    uit.producten.set(pid, weg.product);
    uit.rijen += mats.length + exts.length;
  }
  if (doelGewijzigd) uit.producten.set(naar, productVanDraft(doel, toolId, doelDraft, doel.actief));
  return uit;
}
