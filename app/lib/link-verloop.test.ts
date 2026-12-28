import { describe, expect, it } from "vitest";
import { linkVerlopen, linkWerkt } from "./link-verloop";

describe("publieke links", () => {
  const nu = new Date("2027-06-15T12:00:00Z");
  it("verlopen pas na de ingestelde termijn", () => {
    expect(linkVerlopen("2026-07-01", 12, nu)).toBe(false);
    expect(linkVerlopen("2026-06-01", 12, nu)).toBe(true);
    expect(linkVerlopen(null, 12, nu)).toBe(false);
    expect(linkVerlopen("geen-datum", 12, nu)).toBe(false);
  });
  it("een ingetrokken link werkt nooit, ook niet als hij nog niet is verlopen", () => {
    expect(linkWerkt({ ingetrokkenOp: new Date(), referentie: "2027-06-01", maanden: 12 }, nu)).toBe(false);
    expect(linkWerkt({ ingetrokkenOp: null, referentie: "2027-06-01", maanden: 12 }, nu)).toBe(true);
  });
});
