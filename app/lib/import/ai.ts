import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { AiUitvoer, aiJsonSchema } from "./ai-schema";
import { SYSTEEM_PROMPT } from "./prompt";

export const AI_MODEL = "claude-sonnet-5-5";

export type AiGebruik = { invoerTokens: number; uitvoerTokens: number; cacheLeesTokens: number; cacheSchrijfTokens: number };
export type AiResultaat = { uitvoer: unknown; model: string; gebruik: AiGebruik };
// Eén aanroep: de vaste instructie plus de rijen van dit deel. Los van de rest zodat de verwerking te testen is met een vervanger.
export type AiMapper = (invoer: string) => Promise<AiResultaat>;

export class AiFout extends Error {
  constructor(public soort: "geweigerd" | "afgekapt" | "ongeldig" | "verbinding" | "niet-ingesteld", bericht: string) {
    super(bericht);
  }
}

// Een vaste uitkomst voor de testomgeving (geen echte aanroepen, geen kosten). Alleen met TEST_PAGES=1 én IMPORT_AI_STUB=1.
function testMapper(): AiMapper {
  return async (invoer) => {
    const rijen = [...invoer.matchAll(/^R(\d+)\t(.*)$/gm)].map((m) => ({ bron: Number(m[1]), cellen: m[2].split("\t") }));
    const uitvoer = {
      onderdelen: rijen.length
        ? [
            {
              template: "overig",
              naam: "Testonderdeel",
              eenheidTekst: "m2",
              werktempoTekst: "",
              werktempoPer: "ONBEKEND",
              materialen: rijen.map((r) => ({ bronRij: r.bron, naam: r.cellen[0] ?? "", prijsTekst: r.cellen[2] ?? "", zekerheid: 0.9 })),
              extras: [],
              zekerheid: 0.9,
              opmerking: "",
            },
          ]
        : [],
      overgeslagen: [],
    };
    return { uitvoer, model: "test", gebruik: { invoerTokens: 0, uitvoerTokens: 0, cacheLeesTokens: 0, cacheSchrijfTokens: 0 } };
  };
}

// Null als er geen sleutel is ingesteld; de verwerking meldt dat dan aan beheer.
export function kiesMapper(): AiMapper | null {
  if (process.env.TEST_PAGES === "1" && process.env.IMPORT_AI_STUB === "1") return testMapper();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  const client = new Anthropic({ apiKey });
  return async (invoer) => {
    let r: Anthropic.Message;
    try {
      r = await client.messages.create({
        model: AI_MODEL,
        max_tokens: 16000,
        // De vaste instructie komt uit de cache bij de volgende aanroepen.
        system: [{ type: "text", text: SYSTEEM_PROMPT, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: invoer }],
        output_config: { effort: "medium", format: { type: "json_schema", schema: aiJsonSchema() } },
      });
    } catch (e) {
      if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError) throw new AiFout("verbinding", "Geen verbinding met de verwerking of te druk.");
      if (e instanceof Anthropic.APIError) throw new AiFout("ongeldig", `Aanroep geweigerd (${e.status}).`);
      throw e;
    }
    if (r.stop_reason === "refusal") throw new AiFout("geweigerd", "De verwerking weigerde dit bestand.");
    if (r.stop_reason === "max_tokens") throw new AiFout("afgekapt", "De uitkomst was te groot voor één aanroep.");
    const tekst = r.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text ?? "";
    let json: unknown;
    try {
      json = JSON.parse(tekst);
    } catch {
      throw new AiFout("ongeldig", "De uitkomst was geen geldige gegevens.");
    }
    const gebruik: AiGebruik = {
      invoerTokens: r.usage.input_tokens,
      uitvoerTokens: r.usage.output_tokens,
      cacheLeesTokens: r.usage.cache_read_input_tokens ?? 0,
      cacheSchrijfTokens: r.usage.cache_creation_input_tokens ?? 0,
    };
    return { uitvoer: json, model: r.model, gebruik };
  };
}

export const valideerAiUitvoer = (ruw: unknown) => AiUitvoer.safeParse(ruw);
