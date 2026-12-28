// Wie ziet een functie? Puur, zodat de regels te testen zijn.
export type FlagBereik = "UIT" | "TEST" | "ADMIN" | "IEDEREEN";
export type FlagContext = { isTest: boolean; isAdmin: boolean };

export function flagAan(bereik: FlagBereik | undefined, ctx: FlagContext): boolean {
  switch (bereik) {
    case "IEDEREEN":
      return true;
    case "TEST":
      return ctx.isTest;
    case "ADMIN":
      return ctx.isAdmin;
    default:
      return false;
  }
}

export function flagsVoorContext(flags: { sleutel: string; bereik: FlagBereik }[], ctx: FlagContext): Record<string, boolean> {
  return Object.fromEntries(flags.map((f) => [f.sleutel, flagAan(f.bereik, ctx)]));
}
