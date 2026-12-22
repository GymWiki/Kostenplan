import { describe, expect, it } from "vitest";
import { METHODE_OPTIES, type Methode } from "@/app/lib/werkzaamheid";
import { HOVENIER_PRESETS } from "./hovenier";
import { methodeNaarInstelling } from "@/app/lib/werkzaamheid";
import { ONDERDEELTYPES, onderdeeltypeVan, toegestaneMethodes } from "./onderdeeltype";
import { REKENMETHODE_SJABLOON } from "./index";

const ALLE = METHODE_OPTIES.map((o) => o.value) as Methode[];

describe("onderdeeltype → eenheden", () => {
  it("elk voorbeeldonderdeel heeft een type, en de eigen eenheid hoort erbij", () => {
    for (const p of HOVENIER_PRESETS) {
      const t = ONDERDEELTYPES[p.id];
      expect(t, p.id).toBeDefined();
      expect(t.methodes.length).toBeGreaterThan(0);
      expect(REKENMETHODE_SJABLOON[p.rekenmethode]).toBeDefined();
      const eenheden = t.methodes.map((m) => methodeNaarInstelling(m).eenheid);
      expect(eenheden, p.id).toContain(p.eenheid);
    }
  });

  it("bestrating biedt nooit per meter of per stuk aan", () => {
    const t = onderdeeltypeVan({ icoon: "BrickWall", omschrijving: "Terras, oprit of pad. De klant vult lengte en breedte in." })!;
    const keuzes = toegestaneMethodes(t, "LENGTE_BREEDTE", ALLE);
    expect(keuzes).toEqual(["M2", "LENGTE_BREEDTE"]);
    expect(keuzes).not.toContain("METER");
    expect(keuzes).not.toContain("STUK");
  });

  it("grondwerk rekent per m³ en tuinonderhoud per bezoek", () => {
    expect(ONDERDEELTYPES["grondwerk-afvoer"].methodes).toEqual(["M3"]);
    expect(HOVENIER_PRESETS.find((p) => p.id === "grondwerk-afvoer")!.eenheid).toBe("m3");
    expect(ONDERDEELTYPES.tuinonderhoud.methodes).toEqual(["BEZOEK"]);
    expect(HOVENIER_PRESETS.find((p) => p.id === "tuinonderhoud")!.eenheid).toBe("bezoek");
  });

  it("een zelfgemaakt onderdeel houdt alle keuzes; een afwijkende huidige keuze blijft zichtbaar", () => {
    expect(onderdeeltypeVan({ icoon: "Shovel", omschrijving: "" })).toBeNull();
    expect(toegestaneMethodes(null, "METER", ALLE)).toEqual(ALLE);
    expect(toegestaneMethodes(ONDERDEELTYPES.bestrating, "METER", ALLE)).toContain("METER");
  });
});
