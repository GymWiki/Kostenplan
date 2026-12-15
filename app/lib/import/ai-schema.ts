import { z } from "zod";

// De vorm waarin het taalmodel het bestand terugmeldt. Bewust alleen tekst en eenvoudige getallen: bedragen en aantallen komen als de
// tekst uit de cel terug en worden pas in code gelezen (zie prijs.ts). Het model mag nooit een bedrag invullen dat niet in het
// bestand staat: ontbreekt het, dan is de tekst leeg.
export const AiRegel = z.object({
  // Rijnummer in het bestand (R-nummer in de invoer).
  bronRij: z.number(),
  naam: z.string(),
  // De tekst van de prijscel, ongewijzigd. Leeg als er geen prijs staat.
  prijsTekst: z.string(),
  // 0 tot 1: hoe zeker is deze regel herkend.
  zekerheid: z.number(),
});

export const AiExtra = AiRegel.extend({
  type: z.enum(["PER_EENHEID", "PER_STUK"]),
  // Een toeslag die altijd meetelt (bijv. afvoer oude bestrating), in plaats van een keuze van de klant.
  altijd: z.boolean(),
});

export const AiOnderdeel = z.object({
  // Id van een branche-template of "overig".
  template: z.string(),
  naam: z.string(),
  // De eenheid zoals die in het bestand staat ("m2", "per stuk", ...), leeg als die ontbreekt.
  eenheidTekst: z.string(),
  // Het werktempo als tekst uit het bestand en waar het per geldt; leeg als het bestand er niets over zegt.
  werktempoTekst: z.string(),
  werktempoPer: z.enum(["UUR", "DAGDEEL", "DAG", "ONBEKEND"]),
  materialen: z.array(AiRegel),
  extras: z.array(AiExtra),
  zekerheid: z.number(),
  // Korte opmerking voor beheer over twijfel of wat er mist.
  opmerking: z.string(),
});

export const AiUitvoer = z.object({
  onderdelen: z.array(AiOnderdeel),
  overgeslagen: z.array(z.object({ bronRij: z.number(), reden: z.string() })),
});

export type AiUitvoerType = z.infer<typeof AiUitvoer>;
export const aiJsonSchema = () => z.toJSONSchema(AiUitvoer) as Record<string, unknown>;
