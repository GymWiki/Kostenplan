import { describe, expect, it } from "vitest";
import { configVanProducten, invoerVanKlant } from "@/app/lib/pricing/adapters";
import { berekenPrijs } from "@/app/lib/pricing/engine";
import { BASIS_KOSTEN, optie, product } from "@/app/lib/pricing/test-helpers";
import type { CalcCostSettings } from "@/app/lib/calculate";
import { bouwLeadSnapshot } from "./lead-snapshot";

// Het gemelde voorbeeld: arbeid 12,60 + materiaal 210,00 + transport 25,00 + voorrijkosten 0,00 = 247,60 excl.;
// btw 52,00 (zo laat de rekenkern het zien: 247,60 × 1,21 = 299,60). Met 10% marge over het totaal was het
// getoonde totaal 329,56 (= 299,60 × 1,10) terwijl de regels op 299,60 uitkomen.
function snapshotVan(kosten: Partial<CalcCostSettings>) {
  const producten = [product({ id: "p", eenheid: "m2", productiviteit: 20, materiaalCategorieen: [{ id: "c", naam: "Materiaal", materialen: [optie("m", "Materiaal", 21)] }], transportkostenOverride: 25, voorrijkostenOverride: 0 })];
  const basis: CalcCostSettings = { ...BASIS_KOSTEN, arbeidStapEenheid: "UUR", arbeidTariefUur: 25.2, ...kosten };
  const config = configVanProducten(producten, basis, {});
  const invoer = invoerVanKlant({ producten, hoeveelheden: { p: 10 } });
  const resultaat = berekenPrijs(config, invoer);
  return { snap: bouwLeadSnapshot({ config, invoer, resultaat }), resultaat };
}

const cent = (n: number) => Math.round(n * 100);

describe("leadsnapshot: kostenopbouw telt op", () => {
  for (const btw of [0, 9, 21]) {
    for (const modus of ["GEEN", "TOTAAL", "PER_PRODUCT"] as const) {
      it(`btw ${btw}%, bandbreedte ${modus}: subtotaal + btw = totaal en de kostensoorten tellen op tot het subtotaal`, () => {
        const { snap } = snapshotVan({ btwPercentage: btw, bandbreedteModus: modus });
        const som = snap.arbeidskosten + snap.materiaalkosten + snap.transportkosten + snap.voorrijkosten;
        expect(cent(som)).toBe(cent(snap.subtotaal));
        expect(cent(snap.subtotaal + snap.btw)).toBe(cent(snap.totaal));
      });
    }
  }

  it("het gemelde voorbeeld: 12,60 + 210,00 + 25,00 + 0,00 = 247,60 excl., btw 52,00, totaal 299,60 (niet 329,56)", () => {
    for (const modus of ["GEEN", "TOTAAL"] as const) {
      const { snap } = snapshotVan({ bandbreedteModus: modus });
      expect([snap.arbeidskosten, snap.materiaalkosten, snap.transportkosten, snap.voorrijkosten]).toEqual([12.6, 210, 25, 0]);
      expect(snap.subtotaal).toBe(247.6);
      expect(snap.btw).toBe(52);
      expect(snap.totaal).toBe(299.6);
    }
  });

  it("bandbreedte over het totaal (+10%): het totaal is het midden en de bovengrens staat apart", () => {
    const { snap, resultaat } = snapshotVan({ bandbreedteModus: "TOTAAL", bandbreedteMargeOmhoog: 10, bandbreedteMargeOmlaag: 10 });
    expect(snap.totaal).toBe(resultaat.totaalInclCenten / 100);
    expect(snap.totaalMax).toBe(Math.round(resultaat.totaalInclCenten * 1.1) / 100);
    expect(snap.totaalMax!).toBeGreaterThan(snap.totaal);
    expect(snap.bandbreedte).toBe(true);
  });

  it("zonder bandbreedte is er geen totaalMax", () => {
    expect(snapshotVan({ bandbreedteModus: "GEEN" }).snap.totaalMax).toBeUndefined();
  });

  it("randgeval: 0 voorrijkosten en afronding op hele centen", () => {
    const { snap } = snapshotVan({ btwPercentage: 9, bandbreedteModus: "GEEN", voorrijTarief: 0 });
    expect(snap.voorrijkosten).toBe(0);
    expect(Math.abs(snap.totaal * 100 - Math.round(snap.totaal * 100))).toBeLessThan(1e-6);
  });
});
