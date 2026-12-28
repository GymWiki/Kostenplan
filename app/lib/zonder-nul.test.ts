import { describe, expect, it } from "vitest";
import { bevatNul } from "./zonder-nul";

describe("bevatNul", () => {
  it("vindt een NUL-teken diep in de invoer en negeert de letterlijke tekst \\u0000", () => {
    expect(bevatNul({ a: [{ b: "x\u0000y" }] })).toBe(true);
    expect(bevatNul({ a: ["gewoon", 5, null] })).toBe(false);
    expect(bevatNul("\\u0000 als tekst")).toBe(false);
  });
});
