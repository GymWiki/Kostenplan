// De ene plek waar een extra optie die hoeveelheid vervangt wordt verrekend (bijv. een poort in een schutting, een uitsparing in
// een terras). Gebruikt door de rekenkern (en dus door het voorbeeld, de publieke rekentool, de embed, de aanvraag en de
// offerte) en door de tekst voor de klant ("7 m − 2 × Metalen tussenstuk (1,8 m) = 3,4 m").
//
//   effectieveHoeveelheid = max(0, hoeveelheid − Σ(aantal × vervangt))
//
// Materialen en andere dingen die per eenheid rekenen gaan over de effectieve hoeveelheid; de optie zelf blijft een eigen post
// (aantal × stukprijs). Nooit negatief, nooit NaN, op 2 decimalen als er iets vervangen wordt.

export type Vervanger = { naam: string; aantal: number; vervangt: number };
export type EffectieveHoeveelheid = {
  // De hoeveelheid waarover per eenheid wordt gerekend.
  effectief: number;
  // De opties die echt iets vervangen (aantal en vervangt > 0), in de volgorde van invoer.
  vervangen: Vervanger[];
};

const goed = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;
const rond2 = (x: number) => Math.round(x * 100) / 100;

export function effectieveHoeveelheid(hoeveelheid: number, vervangers: readonly Vervanger[]): EffectieveHoeveelheid {
  const basis = Number.isFinite(hoeveelheid) && hoeveelheid > 0 ? hoeveelheid : 0;
  const vervangen = vervangers.filter((v) => goed(v.aantal) && goed(v.vervangt)).map((v) => ({ naam: v.naam, aantal: v.aantal, vervangt: v.vervangt }));
  if (vervangen.length === 0) return { effectief: basis, vervangen: [] };
  const weg = vervangen.reduce((som, v) => som + v.aantal * v.vervangt, 0);
  return { effectief: Math.max(0, rond2(basis - weg)), vervangen };
}

// "7 m − 2 × Metalen tussenstuk (1,8 m) = 3,4 m" voor de klant; null als er niets vervangen wordt.
export function vervangenUitleg(hoeveelheid: number, eenheid: string, r: EffectieveHoeveelheid): string | null {
  if (r.vervangen.length === 0) return null;
  const getal = (x: number) => String(rond2(x)).replace(".", ",");
  const delen = r.vervangen.map((v) => `${getal(v.aantal)} × ${v.naam} (${getal(v.vervangt)} ${eenheid})`);
  return `${getal(hoeveelheid)} ${eenheid} − ${delen.join(" − ")} = ${getal(r.effectief)} ${eenheid}`;
}
