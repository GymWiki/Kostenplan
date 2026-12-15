// Een bedrag uit een cel van een prijslijst, in code (nooit door het taalmodel): "85", "85,50", "€ 1.250,00", "4.95", "12 euro excl. btw".
// Geeft null bij alles wat geen duidelijk bedrag is.
export function parsePrijs(ruw: string): number | null {
  let t = ruw.toLowerCase().replace(/€|eur(o)?|excl\.?|incl\.?|btw|ex\.?/g, "").replace(/\s+/g, "").trim();
  t = t.replace(/[.,][-–]+$/, "").replace(/^[a-z]+/, "").replace(/[a-z]+$/, "");
  if (t === "" || !/^[-0-9.,]+$/.test(t)) return null;
  if (t.startsWith("-")) return null;
  const komma = t.lastIndexOf(",");
  const punt = t.lastIndexOf(".");
  let genormaliseerd: string;
  if (komma !== -1 && punt !== -1) {
    // Het laatste teken is het decimaalteken, het andere is een duizendtalscheiding.
    genormaliseerd = komma > punt ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  } else if (komma !== -1) {
    genormaliseerd = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  } else if (punt !== -1) {
    // "1.250" of "12.500" = duizendtallen; "4.95" of "12.5" = decimalen.
    genormaliseerd = /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t;
  } else {
    genormaliseerd = t;
  }
  if ((genormaliseerd.match(/\./g) ?? []).length > 1) return null;
  const n = Number(genormaliseerd);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

// Een aantal (bijv. werktempo): zelfde regels, maar zonder valuta.
export function parseAantal(ruw: string): number | null {
  const n = parsePrijs(ruw.replace(/[a-z/²³]+/gi, " ").trim().split(" ")[0] ?? "");
  return n;
}
