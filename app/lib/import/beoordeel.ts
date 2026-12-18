import type { Draft } from "@/app/lib/draft";
import { valideerDraft } from "@/app/lib/werkzaamheid-db";
import { parseGetal } from "@/app/lib/sjablonen";
import type { WerkzaamheidDraft } from "@/app/lib/werkzaamheid";

// Wat er nog moet gebeuren voordat een concept een rekentool kan worden: de controle die de editor zelf ook doet, plus een duidelijke
// melding per ontbrekende prijs. Puur, dus ook in het reviewscherm te gebruiken terwijl je typt.
export type Probleem = { onderdeelId: string; onderdeel: string; tekst: string };

export function beoordeelConcept(draft: Draft): Probleem[] {
  const uit: Probleem[] = [];
  const namen = new Set<string>();
  if (draft.calculator.werkzaamheden.length === 0) uit.push({ onderdeelId: "", onderdeel: "", tekst: "Er zijn nog geen onderdelen." });
  for (const w of draft.calculator.werkzaamheden) {
    const d = w.draft as WerkzaamheidDraft;
    const p = (tekst: string) => uit.push({ onderdeelId: w.id, onderdeel: d.naam, tekst });
    const sleutel = d.naam.trim().toLowerCase();
    if (namen.has(sleutel)) p("Er is nog een onderdeel met dezelfde naam.");
    namen.add(sleutel);
    if (!d.methode) p("Kies hoe dit onderdeel wordt gerekend (per meter, m², lengte × breedte of per stuk).");
    for (const m of d.materialen) {
      if (m.prijs.trim() === "" || Number.isNaN(parseGetal(m.prijs, NaN))) p(`Prijs ontbreekt bij "${m.naam}".`);
    }
    for (const e of d.extras ?? []) {
      if (e.prijs.trim() === "" || Number.isNaN(parseGetal(e.prijs, NaN))) p(`Prijs ontbreekt bij extra "${e.naam}".`);
    }
    const fout = valideerDraft(d);
    if (fout && !fout.toLowerCase().includes("prijs")) p(fout);
  }
  return uit;
}
