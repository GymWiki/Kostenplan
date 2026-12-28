import { z } from "zod";
import { parseGetal } from "@/app/lib/sjablonen";

// De korte vragenlijst bij een inrichtingsaanvraag. Het formulier levert tekst; dit schema leest en begrenst die.
const bedrag = (max: number) => z.number().min(0).max(max);

export const Vragenlijst = z.object({
  uurtarief: bedrag(1000),
  // Vrije tekst ("Zwolle en 30 km eromheen"); beheer zet dit om naar het werkgebied van de rekentool.
  werkgebied: z.string().max(200),
  minimumkosten: bedrag(100000).nullable(),
  voorrijkosten: bedrag(1000),
  btw: z.union([z.literal(0), z.literal(9), z.literal(21)]),
  // VERKOOP: de prijzen in het bestand zijn wat de klant betaalt (standaard). INKOOP: de marge komt er in code bovenop.
  prijsBasis: z.enum(["VERKOOP", "INKOOP"]),
  marge: bedrag(500),
});
export type VragenlijstType = z.infer<typeof Vragenlijst>;

export const VRAGENLIJST_STANDAARD: VragenlijstType = { uurtarief: 55, werkgebied: "", minimumkosten: null, voorrijkosten: 35, btw: 21, prijsBasis: "VERKOOP", marge: 0 };

const getal = (v: FormDataEntryValue | null) => {
  const t = typeof v === "string" ? v.trim() : "";
  return t === "" ? null : parseGetal(t, NaN);
};

export type VragenlijstFouten = Partial<Record<keyof VragenlijstType, string>>;

// Leest het formulier: geeft de antwoorden, of per veld een melding in gewone taal.
export function leesVragenlijst(f: FormData): { ok: true; waarde: VragenlijstType } | { ok: false; fouten: VragenlijstFouten } {
  const fouten: VragenlijstFouten = {};
  const geld = (naam: keyof VragenlijstType, label: string, max: number, verplicht: boolean): number | null => {
    const n = getal(f.get(naam));
    if (n === null) {
      if (verplicht) fouten[naam] = `Vul ${label} in.`;
      return null;
    }
    if (Number.isNaN(n) || n < 0) fouten[naam] = `${label[0].toUpperCase()}${label.slice(1)} moet een bedrag van 0 of meer zijn.`;
    else if (n > max) fouten[naam] = `Dit bedrag is erg hoog. Controleer of je het goed hebt ingevuld.`;
    return n;
  };
  const uurtarief = geld("uurtarief", "je uurtarief", 1000, true);
  const voorrijkosten = geld("voorrijkosten", "je voorrijkosten (0 mag ook)", 1000, true);
  const minimumkosten = geld("minimumkosten", "je minimumbedrag", 100000, false);
  const btwRuw = Number(String(f.get("btw") ?? "21"));
  const btw = btwRuw === 0 || btwRuw === 9 || btwRuw === 21 ? btwRuw : null;
  if (btw === null) fouten.btw = "Kies 0%, 9% of 21%.";
  const prijsBasis = f.get("prijsBasis") === "INKOOP" ? "INKOOP" : "VERKOOP";
  const marge = prijsBasis === "INKOOP" ? geld("marge", "je opslag in procenten", 500, true) : 0;
  const werkgebied = String(f.get("werkgebied") ?? "").trim().slice(0, 200);
  if (Object.keys(fouten).length > 0) return { ok: false, fouten };
  const r = Vragenlijst.safeParse({ uurtarief, werkgebied, minimumkosten, voorrijkosten, btw, prijsBasis, marge: marge ?? 0 });
  return r.success ? { ok: true, waarde: r.data } : { ok: false, fouten: { uurtarief: "Controleer je antwoorden." } };
}
