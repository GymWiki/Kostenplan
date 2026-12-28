// Publieke links (offerte en factuur) zijn onraadbaar, maar mogen niet eeuwig werken en moeten in te trekken zijn.
// Een offerte-link werkt tot 12 maanden na de geldigheidsdatum, een factuur-link tot 24 maanden na de factuurdatum.
export const OFFERTE_LINK_MAANDEN = 12;
export const FACTUUR_LINK_MAANDEN = 24;

export function linkVerlopen(referentie: Date | string | null | undefined, maanden: number, nu: Date = new Date()): boolean {
  if (!referentie) return false;
  const d = new Date(referentie);
  if (Number.isNaN(d.getTime())) return false;
  d.setMonth(d.getMonth() + maanden);
  return nu.getTime() > d.getTime();
}

export function linkWerkt(o: { ingetrokkenOp: Date | null; referentie: Date | string | null | undefined; maanden: number }, nu: Date = new Date()): boolean {
  return o.ingetrokkenOp === null && !linkVerlopen(o.referentie, o.maanden, nu);
}
