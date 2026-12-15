import { draftSchema, DRAFT_VERSIE, MAX_EXTRAS, MAX_MATERIALEN, MAX_ONDERDELEN, nieuweId, type Draft, type DraftWerkzaamheid } from "@/app/lib/draft";
import { HOVENIER_PRESETS } from "@/app/lib/presets";
import { valideerDraft } from "@/app/lib/werkzaamheid-db";
import type { WerkzaamheidDraft } from "@/app/lib/werkzaamheid";
import type { AiUitvoerType } from "./ai-schema";
import type { Ruwe } from "./bestand";
import { parseAantal, parsePrijs } from "./prijs";
import { eenheidUitTekst, templateVan } from "./templates";
import type { VragenlijstType } from "./vragenlijst";

// Stap 3 en 4 van de inrichting, alleen in code: de uitkomst van het taalmodel nalopen (het model wordt nooit blind vertrouwd),
// bedragen zelf lezen, eenheden controleren en er een concept van maken in dezelfde vorm als een concept uit de browser.

export type Melding = { onderdeel: string | null; veld: string; ernst: "blokkerend" | "let-op" | "info"; tekst: string; bronRij?: number };

export type OnderdeelBron = {
  // Het id van het onderdeel in het concept, zodat de bron ook na aanpassen en weghalen bij het juiste onderdeel blijft.
  id: string;
  template: string;
  zekerheid: number;
  opmerking: string;
  materialen: { sleutel: string; bronRij: number; cellen: string[]; zekerheid: number }[];
  extras: { sleutel: string; bronRij: number; cellen: string[]; zekerheid: number }[];
};

export type ConceptResultaat = { draft: Draft | null; meldingen: Melding[]; bronnen: OnderdeelBron[] };

const MAX_PRIJS_PER_EENHEID = 10_000;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, " ").trim();
const nl = (n: number) => String(Math.round(n * 1000) / 1000).replace(".", ",");
const kort = (s: string, max: number) => s.replace(/[<>]/g, "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);

export function bouwConcept(invoer: { bedrijfsnaam: string; ruw: Pick<Ruwe, "rijen">; ai: AiUitvoerType; vragenlijst: VragenlijstType; urenPerDag?: number; urenPerDagdeel?: number }): ConceptResultaat {
  const { ai, vragenlijst } = invoer;
  const urenPerDag = invoer.urenPerDag ?? 8;
  const urenPerDagdeel = invoer.urenPerDagdeel ?? 4;
  const rijen = new Map(invoer.ruw.rijen.map((r) => [r.bron, r.cellen]));
  const meldingen: Melding[] = [];
  const bronnen: OnderdeelBron[] = [];
  const werkzaamheden: DraftWerkzaamheid[] = [];
  const namenGezien = new Set<string>();
  let teller = 0;

  if (ai.onderdelen.length > MAX_ONDERDELEN) meldingen.push({ onderdeel: null, veld: "onderdelen", ernst: "blokkerend", tekst: `Er zijn ${ai.onderdelen.length} onderdelen gevonden; een rekentool heeft er maximaal ${MAX_ONDERDELEN}.` });

  for (const o of ai.onderdelen.slice(0, MAX_ONDERDELEN)) {
    const naam = kort(o.naam, 120) || "Onderdeel";
    const meld = (veld: string, ernst: Melding["ernst"], tekst: string, bronRij?: number) => meldingen.push({ onderdeel: naam, veld, ernst, tekst, bronRij });
    const template = templateVan(o.template);
    if (namenGezien.has(norm(naam))) meld("naam", "blokkerend", "Er is nog een onderdeel met dezelfde naam (dubbel).");
    namenGezien.add(norm(naam));
    if (o.zekerheid < 0.5) meld("onderdeel", "let-op", "Dit onderdeel is met weinig zekerheid herkend.");
    if (o.opmerking.trim()) meld("onderdeel", "info", kort(o.opmerking, 300));

    // Eenheid en rekenmethode: uit het bestand, anders (met een melding) die van het template, anders onbekend.
    let eenheid = eenheidUitTekst(o.eenheidTekst);
    if (!eenheid && o.eenheidTekst.trim() !== "") meld("eenheid", "blokkerend", `Onbekende eenheid "${kort(o.eenheidTekst, 40)}".`);
    if (!eenheid && o.eenheidTekst.trim() === "") {
      if (template) {
        eenheid = { methode: template.methode, eenheid: template.eenheid };
        meld("eenheid", "let-op", "Geen eenheid in het bestand; de standaard van het soort onderdeel is gebruikt.");
      } else meld("eenheid", "blokkerend", "Geen eenheid in het bestand en geen standaard bekend.");
    }

    const werkId = nieuweId();
    const bron: OnderdeelBron = { id: werkId, template: template?.id ?? "overig", zekerheid: o.zekerheid, opmerking: kort(o.opmerking, 300), materialen: [], extras: [] };

    const lees = (r: { bronRij: number; naam: string; prijsTekst: string; zekerheid: number }, soort: "materiaal" | "extra") => {
      const cellen = rijen.get(r.bronRij);
      if (!cellen) {
        meld(soort, "let-op", `Een regel verwijst naar een rij die niet bestaat (R${r.bronRij}) en is overgeslagen.`, r.bronRij);
        return null;
      }
      const regelNaam = kort(r.naam, 120);
      if (regelNaam === "") {
        meld(soort, "let-op", `Een regel zonder naam (R${r.bronRij}) is overgeslagen.`, r.bronRij);
        return null;
      }
      const rijTekst = norm(cellen.join(" "));
      let zekerheid = r.zekerheid;
      if (!rijTekst.includes(norm(regelNaam))) {
        zekerheid = Math.min(zekerheid, 0.4);
        meld(soort, "let-op", `"${regelNaam}" staat niet letterlijk in rij ${r.bronRij}; controleer de naam.`, r.bronRij);
      }
      // Een prijs telt alleen als die letterlijk in de bronrij staat: zo kan er geen bedrag bijkomen dat niet in het bestand staat.
      let prijs: number | null = null;
      const tekst = r.prijsTekst.trim();
      if (tekst !== "") {
        if (!cellen.some((c) => c === tekst || c.includes(tekst))) {
          meld(soort, "blokkerend", `De prijs bij "${regelNaam}" staat niet in rij ${r.bronRij} van het bestand en is niet overgenomen.`, r.bronRij);
        } else {
          prijs = parsePrijs(tekst);
          if (prijs === null) meld(soort, "blokkerend", `De prijs "${kort(tekst, 30)}" bij "${regelNaam}" is geen bedrag.`, r.bronRij);
        }
      }
      if (prijs === null && tekst === "") meld(soort, "blokkerend", `Prijs ontbreekt bij "${regelNaam}".`, r.bronRij);
      if (prijs !== null && prijs <= 0) meld(soort, "let-op", `De prijs bij "${regelNaam}" is ${nl(prijs)}; controleer dit.`, r.bronRij);
      if (prijs !== null && prijs > MAX_PRIJS_PER_EENHEID) {
        meld(soort, "blokkerend", `De prijs bij "${regelNaam}" (${nl(prijs)}) is onrealistisch hoog.`, r.bronRij);
      }
      if (prijs !== null && vragenlijst.prijsBasis === "INKOOP" && vragenlijst.marge > 0) prijs = Math.round(prijs * (1 + vragenlijst.marge / 100) * 100) / 100;
      return { regelNaam, prijs, cellen, zekerheid };
    };

    const gezienMat = new Set<string>();
    const materialen: NonNullable<WerkzaamheidDraft["materialen"]> = [];
    for (const r of o.materialen.slice(0, MAX_MATERIALEN)) {
      const x = lees(r, "materiaal");
      if (!x) continue;
      if (gezienMat.has(norm(x.regelNaam))) {
        meld("materiaal", "blokkerend", `"${x.regelNaam}" komt dubbel voor.`, r.bronRij);
        continue;
      }
      gezienMat.add(norm(x.regelNaam));
      const sleutel = `m-${++teller}`;
      materialen.push({ sleutel, naam: x.regelNaam, prijs: x.prijs === null ? "" : nl(x.prijs), prijsMin: "", prijsMax: "", productiviteitOverride: "", isVoorbeeld: false });
      bron.materialen.push({ sleutel, bronRij: r.bronRij, cellen: x.cellen, zekerheid: x.zekerheid });
    }
    if (o.materialen.length > MAX_MATERIALEN) meld("materiaal", "blokkerend", `Meer dan ${MAX_MATERIALEN} materialen; de rest is niet overgenomen.`);
    if (materialen.length === 0) {
      meld("materiaal", "blokkerend", "Geen materiaal met een prijs gevonden.");
      materialen.push({ sleutel: `m-${++teller}`, naam: naam, prijs: "", prijsMin: "", prijsMax: "", productiviteitOverride: "", isVoorbeeld: false });
    }

    const extras: NonNullable<WerkzaamheidDraft["extras"]> = [];
    for (const r of o.extras.slice(0, MAX_EXTRAS)) {
      const x = lees(r, "extra");
      if (!x) continue;
      const sleutel = `e-${++teller}`;
      extras.push({ sleutel, naam: x.regelNaam, prijs: x.prijs === null ? "" : nl(x.prijs), type: r.type, altijd: r.altijd });
      bron.extras.push({ sleutel, bronRij: r.bronRij, cellen: x.cellen, zekerheid: x.zekerheid });
    }

    // Werktempo: alleen als het bestand het noemt (en het getal ook echt in een bronrij staat); omgerekend naar aantal per uur.
    let productiviteit = "";
    const tempoTekst = o.werktempoTekst.trim();
    if (tempoTekst !== "") {
      const n = parseAantal(tempoTekst);
      const bronCellen = [...bron.materialen, ...bron.extras].flatMap((b) => b.cellen);
      if (n === null || !(n > 0)) meld("werktempo", "let-op", `Het werktempo "${kort(tempoTekst, 30)}" is niet gelezen.`);
      else if (!bronCellen.some((c) => c.includes(tempoTekst))) meld("werktempo", "let-op", "Het werktempo staat niet in de rijen van dit onderdeel en is niet overgenomen.");
      else if (o.werktempoPer === "ONBEKEND") meld("werktempo", "let-op", "Het werktempo staat in het bestand, maar niet per uur, dagdeel of dag; niet overgenomen.");
      else {
        const perUur = o.werktempoPer === "UUR" ? n : o.werktempoPer === "DAGDEEL" ? n / urenPerDagdeel : n / urenPerDag;
        productiviteit = nl(perUur);
        meld("werktempo", "info", `Werktempo omgerekend naar ${productiviteit} per uur.`);
      }
    }

    const preset = template ? HOVENIER_PRESETS.find((p) => p.id === template.id) : undefined;
    const draft: WerkzaamheidDraft = {
      naam,
      methode: eenheid?.methode ?? null,
      productiviteit,
      transportPerDag: false,
      bandbreedte: false,
      werktempoPerMateriaal: false,
      materialen,
      extras: extras.length > 0 ? extras : undefined,
    };
    const fout = eenheid ? valideerDraft(draft) : null;
    // Ontbrekende prijzen zijn al gemeld; een andere afkeuring van de bestaande controle komt er als melding bij.
    if (fout && !fout.toLowerCase().includes("prijs")) meld("onderdeel", "blokkerend", fout);
    werkzaamheden.push({ id: werkId, actief: true, icoon: preset?.icoon ?? null, presetId: preset?.id ?? null, draft });
    bronnen.push(bron);
  }

  const kandidaat = {
    version: DRAFT_VERSIE,
    id: nieuweId(),
    updatedAt: Date.now(),
    company: { name: kort(invoer.bedrijfsnaam, 80) || "Rekentool", colors: { primair: "#15803d" } },
    tarieven: { tarief: vragenlijst.uurtarief, voorrijkosten: vragenlijst.voorrijkosten, transport: 0 },
    calculator: { name: kort(invoer.bedrijfsnaam, 80) || "Rekentool", werkzaamheden },
  };
  const geldig = draftSchema.safeParse(kandidaat);
  if (!geldig.success) {
    meldingen.push({ onderdeel: null, veld: "concept", ernst: "blokkerend", tekst: "Het concept voldoet niet aan de controle van de rekentool." });
    return { draft: null, meldingen, bronnen };
  }
  if (werkzaamheden.length === 0) meldingen.push({ onderdeel: null, veld: "onderdelen", ernst: "blokkerend", tekst: "Er zijn geen onderdelen gevonden in het bestand." });
  return { draft: geldig.data, meldingen, bronnen };
}

export const heeftBlokkerend = (m: Melding[]) => m.some((x) => x.ernst === "blokkerend");
