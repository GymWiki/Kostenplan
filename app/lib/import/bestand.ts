import Papa from "papaparse";

// Stap 1 van de inrichting: het bestand van de hovenier in code inlezen tot ruwe rijen (geen AI). Grenzen en schoonmaak staan hier, zodat
// alles wat verder gaat klein, schoon en voorspelbaar is.

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_RIJEN = 1000;
export const MAX_KOLOMMEN = 40;
const MAX_CEL = 300;

export type BestandType = "csv" | "xlsx";

export type Ruwe = {
  type: BestandType;
  // Eerste rij met minstens twee gevulde cellen.
  kolommen: string[];
  // Alle volgende niet-lege rijen; `bron` is het rijnummer in het ingelezen bestand (1 = eerste niet-lege regel van een csv, de rij in het blad bij xlsx),
  // zodat een uitkomst terug te vinden is.
  rijen: { bron: number; cellen: string[] }[];
  afgekapt: boolean;
  waarschuwingen: string[];
};

export type LeesResultaat = { ok: true; ruw: Ruwe } | { ok: false; fout: "te-groot" | "leeg" | "onleesbaar" | "type" };

const ZIP = [0x50, 0x4b, 0x03, 0x04];

// Het type volgt uit de inhoud, niet uit de bestandsnaam of het type dat de browser opgeeft.
export function bestandType(buf: Uint8Array): BestandType | null {
  if (ZIP.every((b, i) => buf[i] === b)) return "xlsx";
  const kop = buf.subarray(0, 4096);
  if (kop.includes(0)) return null; // binair, geen tekst
  return "csv";
}

function schoon(waarde: unknown): string {
  if (waarde === null || waarde === undefined) return "";
  const tekst = waarde instanceof Date ? waarde.toISOString().slice(0, 10) : String(waarde);
  // Stuurtekens eruit, spaties samenvoegen, lengte begrensen.
  return tekst.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_CEL);
}

function bouwRuw(type: BestandType, alle: unknown[][]): LeesResultaat {
  const waarschuwingen: string[] = [];
  const rijen = alle.map((r, i) => ({ bron: i + 1, cellen: r.map(schoon) }));
  const gevuld = (r: { cellen: string[] }) => r.cellen.filter((c) => c !== "").length;
  const kopIndex = rijen.findIndex((r) => gevuld(r) >= 2);
  if (kopIndex === -1) return { ok: false, fout: "leeg" };

  // Lege kolommen (aan de zijkant en tussendoor) vallen weg; kolom 0 blijft de eerste gevulde kolom.
  const breedte = Math.max(...rijen.map((r) => r.cellen.length));
  const gebruikt: number[] = [];
  for (let c = 0; c < breedte; c++) if (rijen.some((r, i) => i >= kopIndex && (r.cellen[c] ?? "") !== "")) gebruikt.push(c);
  if (gebruikt.length > MAX_KOLOMMEN) {
    waarschuwingen.push(`Meer dan ${MAX_KOLOMMEN} kolommen; de rest is genegeerd.`);
    gebruikt.length = MAX_KOLOMMEN;
  }
  const kopCellen = rijen[kopIndex].cellen;
  const gezien = new Map<string, number>();
  const kolommen = gebruikt.map((c, i) => {
    let naam = kopCellen[c] || `kolom ${i + 1}`;
    const n = (gezien.get(naam.toLowerCase()) ?? 0) + 1;
    gezien.set(naam.toLowerCase(), n);
    if (n > 1) naam = `${naam} (${n})`;
    return naam;
  });

  const data = rijen
    .slice(kopIndex + 1)
    .map((r) => ({ bron: r.bron, cellen: gebruikt.map((c) => r.cellen[c] ?? "") }))
    .filter((r) => r.cellen.some((c) => c !== ""));
  if (data.length === 0) return { ok: false, fout: "leeg" };
  const afgekapt = data.length > MAX_RIJEN;
  if (afgekapt) waarschuwingen.push(`Meer dan ${MAX_RIJEN} rijen; de rest is genegeerd.`);
  return { ok: true, ruw: { type, kolommen, rijen: data.slice(0, MAX_RIJEN), afgekapt, waarschuwingen } };
}

export async function leesBestand(buf: Uint8Array): Promise<LeesResultaat> {
  if (buf.byteLength > MAX_BYTES) return { ok: false, fout: "te-groot" };
  if (buf.byteLength === 0) return { ok: false, fout: "leeg" };
  const type = bestandType(buf);
  if (!type) return { ok: false, fout: "type" };
  try {
    if (type === "xlsx") {
      const { readSheet } = await import("read-excel-file/universal-single-thread");
      const blad = (await readSheet(buf)) as unknown[][];
      return bouwRuw("xlsx", blad);
    }
    let tekst = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    if (tekst.charCodeAt(0) === 0xfeff) tekst = tekst.slice(1);
    const r = Papa.parse<string[]>(tekst, { skipEmptyLines: "greedy" });
    // Een tekstbestand zonder bruikbare structuur (één kolom, geen scheidingsteken) is geen prijslijst.
    const rijen = r.data.filter((x): x is string[] => Array.isArray(x));
    return bouwRuw("csv", rijen);
  } catch {
    return { ok: false, fout: "onleesbaar" };
  }
}
