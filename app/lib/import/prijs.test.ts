import { describe, expect, it } from "vitest";
import { parseAantal, parsePrijs } from "./prijs";

describe("parsePrijs", () => {
  it("leest Nederlandse en Engelse notaties", () => {
    expect(parsePrijs("85")).toBe(85);
    expect(parsePrijs("85,50")).toBe(85.5);
    expect(parsePrijs("€ 85,50")).toBe(85.5);
    expect(parsePrijs("€85,-")).toBe(85);
    expect(parsePrijs("1.250,00")).toBe(1250);
    expect(parsePrijs("1,250.00")).toBe(1250);
    expect(parsePrijs("1.250")).toBe(1250);
    expect(parsePrijs("12.500")).toBe(12500);
    expect(parsePrijs("4.95")).toBe(4.95);
    expect(parsePrijs("12.5")).toBe(12.5);
    expect(parsePrijs("12 euro excl. btw")).toBe(12);
    expect(parsePrijs("0")).toBe(0);
  });
  it("geeft null bij alles wat geen bedrag is", () => {
    for (const t of ["", "   ", "n.v.t.", "op aanvraag", "-", "abc", "1.2.3", "-5", "??"]) expect(parsePrijs(t), t).toBeNull();
  });
});

describe("parseAantal", () => {
  it("leest een aantal met eenheid erachter", () => {
    expect(parseAantal("20")).toBe(20);
    expect(parseAantal("12,5 m2")).toBe(12.5);
    expect(parseAantal("onbekend")).toBeNull();
  });
});
