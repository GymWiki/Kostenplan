// Berekeningen voor het statistiekblok en het weekmaximum van het support-dashboard. Puur (geen database), zodat ze te testen zijn.

// Maandag 00:00 (UTC) van de week waarin `nu` valt.
export function weekStart(nu: Date): Date {
  const d = new Date(Date.UTC(nu.getUTCFullYear(), nu.getUTCMonth(), nu.getUTCDate()));
  const dag = (d.getUTCDay() + 6) % 7; // maandag = 0
  d.setUTCDate(d.getUTCDate() - dag);
  return d;
}

// Past er deze week nog een gratis concept bij? `max` 0 betekent: alles op de wachtlijst.
export function wachtlijstNodig(aantalDezeWeek: number, max: number): boolean {
  return aantalDezeWeek >= Math.max(0, max);
}

export type Sessie = { importJobId: string; startOp: Date; eindOp: Date | null };

// Gemiddelde reviewtijd per concept, in seconden: de afgesloten sessies van een concept tellen op, daarna het gemiddelde over de
// concepten. Een lopende sessie (zonder eindtijd) telt niet mee. Null zonder afgesloten sessies.
export function gemiddeldeReviewSeconden(sessies: Sessie[]): number | null {
  const perConcept = new Map<string, number>();
  for (const s of sessies) {
    if (!s.eindOp) continue;
    const sec = Math.max(0, (s.eindOp.getTime() - s.startOp.getTime()) / 1000);
    perConcept.set(s.importJobId, (perConcept.get(s.importJobId) ?? 0) + sec);
  }
  if (perConcept.size === 0) return null;
  let som = 0;
  for (const v of perConcept.values()) som += v;
  return som / perConcept.size;
}

// Conversie van preview naar Pro: van de opgeleverde concepten, welk deel is nu van een Pro-bedrijf? Null zonder opgeleverde concepten.
export function conversie(opgeleverd: { isPro: boolean }[]): { aantal: number; pro: number; percentage: number | null } {
  const pro = opgeleverd.filter((o) => o.isPro).length;
  return { aantal: opgeleverd.length, pro, percentage: opgeleverd.length === 0 ? null : Math.round((pro / opgeleverd.length) * 1000) / 10 };
}

export function formatDuur(seconden: number | null): string {
  if (seconden === null) return "–";
  const min = Math.round(seconden / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} u ${min % 60} min`;
}
