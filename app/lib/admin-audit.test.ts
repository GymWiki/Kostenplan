import { describe, expect, it } from "vitest";
import { verschil } from "./admin-audit";

describe("verschil", () => {
  it("geeft alleen de gewijzigde velden (zonder updatedAt)", () => {
    const r = verschil({ id: "1", naam: "Oud", prijs: 10, updatedAt: new Date(1) }, { id: "1", naam: "Nieuw", prijs: 10, updatedAt: new Date(2) });
    expect(r).toEqual({ oud: { naam: "Oud" }, nieuw: { naam: "Nieuw" } });
  });
  it("een nieuwe rij toont alles, een verwijderde rij alleen de oude waarden", () => {
    expect(verschil(null, { id: "1", naam: "A" })).toEqual({ oud: null, nieuw: { id: "1", naam: "A" } });
    expect(verschil({ id: "1", naam: "A" }, null)).toEqual({ oud: { id: "1", naam: "A" }, nieuw: null });
  });
  it("zet datums om naar tekst en kapt lange teksten af", () => {
    const r = verschil({ a: new Date("2026-01-01T00:00:00Z"), t: "x" }, { a: new Date("2026-01-02T00:00:00Z"), t: "y".repeat(700) });
    expect(r.oud?.a).toBe("2026-01-01T00:00:00.000Z");
    expect(String(r.nieuw?.t).length).toBeLessThan(600);
  });
});
