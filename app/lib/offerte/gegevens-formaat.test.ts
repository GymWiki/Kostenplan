import { describe, expect, it } from "vitest";
import { valideerFormaat } from "./gegevens";

describe("valideerFormaat: telefoon en website", () => {
  it("geeft een melding bij letters in het telefoonnummer en bij een website zonder domein", () => {
    const f = valideerFormaat({ telefoon: "abc", website: "geen site" });
    expect(f.telefoon).toMatch(/telefoonnummer/);
    expect(f.website).toMatch(/www\./);
  });
  it("accepteert gewone invoer", () => {
    expect(valideerFormaat({ telefoon: "06 12345678", website: "www.devries.nl" })).toEqual({});
    expect(valideerFormaat({ telefoon: "+31 6 1234 5678", website: "https://devries.nl/contact" })).toEqual({});
    expect(valideerFormaat({ telefoon: "", website: "" })).toEqual({});
  });
});
