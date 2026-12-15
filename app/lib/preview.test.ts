import { describe, expect, it } from "vitest";
import { isPreviewBeperkt, PREVIEW_DAGEN, previewStatus, previewTekst, previewVerlooptOpVanaf } from "./preview";

const nu = new Date("2026-12-15T10:00:00Z");

describe("previewStatus", () => {
  it("een gewone rekentool is nooit beperkt", () => {
    expect(previewStatus(null, "GRATIS", nu)).toEqual({ soort: "geen" });
    expect(isPreviewBeperkt(previewStatus(undefined, "PLUS", nu))).toBe(false);
  });
  it("een voorbeeld telt af en verloopt na 14 dagen", () => {
    const eind = previewVerlooptOpVanaf(nu);
    expect(eind.toISOString()).toBe("2026-12-29T10:00:00.000Z");
    expect(PREVIEW_DAGEN).toBe(14);
    expect(previewStatus(eind, "GRATIS", nu)).toMatchObject({ soort: "actief", dagenOver: 14 });
    expect(previewStatus(eind, "GRATIS", new Date("2026-12-28T11:00:00Z"))).toMatchObject({ soort: "actief", dagenOver: 1 });
    expect(previewStatus(eind, "GRATIS", eind)).toMatchObject({ soort: "verlopen" });
    expect(previewStatus(eind, "PLUS", new Date("2027-01-30T00:00:00Z"))).toMatchObject({ soort: "verlopen" });
  });
  it("met Pro vervalt de beperking meteen, ook als de datum voorbij is", () => {
    const eind = previewVerlooptOpVanaf(nu);
    expect(previewStatus(eind, "PRO", nu)).toEqual({ soort: "geen" });
    expect(previewStatus(eind, "PRO", new Date("2027-06-01T00:00:00Z"))).toEqual({ soort: "geen" });
  });
  it("toont een korte tekst voor de lijst", () => {
    expect(previewTekst({ soort: "actief", dagenOver: 12, verlooptOp: nu })).toBe("Voorbeeld · nog 12 dagen");
    expect(previewTekst({ soort: "actief", dagenOver: 1, verlooptOp: nu })).toBe("Voorbeeld · nog 1 dag");
    expect(previewTekst({ soort: "verlopen", verlooptOp: nu })).toBe("Voorbeeld · verlopen");
    expect(previewTekst({ soort: "geen" })).toBe("");
  });
});
