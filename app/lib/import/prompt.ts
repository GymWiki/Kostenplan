import { IMPORT_TEMPLATES } from "./templates";
import type { Ruwe } from "./bestand";

// De vaste instructie (met de templates) staat vooraan en verandert niet per aanvraag, zodat die uit de prompt-cache komt.
export const SYSTEEM_PROMPT = `Je zet de prijslijst van een Nederlandse hovenier om naar onderdelen voor een rekentool. Je krijgt de rijen van een bestand en geeft alleen gestructureerde gegevens terug.

Regels:
- Gebruik uitsluitend wat in de rijen staat. Verzin nooit een prijs, eenheid, werktempo of materiaal. Ontbreekt iets, laat de tekst dan leeg.
- Geef een prijs terug als de tekst van de cel, ongewijzigd (bijv. "85,50" of "€ 1.250,00"). Reken niets om en tel niets op.
- Elke regel verwijst met bronRij naar het R-nummer van de rij waar hij vandaan komt.
- Een onderdeel is een soort werk (bijv. een schutting, een terras). De materialen of soorten waaruit de klant kiest zijn de regels daarbinnen. Opties die de klant erbij kan kiezen of toeslagen horen bij extras.
- Kies bij template het id uit de lijst hieronder dat het beste past, of "overig" als niets past. Een template geeft alleen de standaardnaam van de keuzegroep en de eenheid; je neemt er geen prijzen of werktempo's van over.
- Koppen, totalen, tussenkopjes, voorwaarden en lege informatie sla je over (zet ze in overgeslagen met een korte reden).
- Bij twijfel: zekerheid laag (onder 0,5) en leg in opmerking kort uit wat onduidelijk is. Gokken is erger dan leeglaten.
- Schrijf namen netjes in het Nederlands, zonder hoofdletter-gebrul, maar verander de betekenis niet.

Templates (id: naam, eenheid, herkenning):
${IMPORT_TEMPLATES.map((t) => `- ${t.id}: ${t.naam}, ${t.eenheid}, herkenning: ${t.herkenning.join(", ")}`).join("\n")}
- overig: alles wat niet bij een template past`;

// Alleen de nodige tekst naar het model: kolomnamen en per rij het R-nummer met de gevulde cellen (tab-gescheiden).
export function bouwInvoer(ruw: Pick<Ruwe, "kolommen" | "rijen">, rijen = ruw.rijen): string {
  const kop = ruw.kolommen.join("\t");
  const regels = rijen.map((r) => `R${r.bron}\t${r.cellen.join("\t")}`);
  return `Kolommen: ${kop}\n\nRijen:\n${regels.join("\n")}`;
}

export const RIJEN_PER_AANROEP = 150;
