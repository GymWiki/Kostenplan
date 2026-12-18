import { describe, expect, it } from "vitest";
import { isAdminClaim } from "./admin-rechten";
import { hovenierStatus } from "./admin-status";

describe("isAdminClaim", () => {
  it("is alleen waar voor app_metadata.rol = admin", () => {
    expect(isAdminClaim({ app_metadata: { rol: "admin" } })).toBe(true);
    expect(isAdminClaim({ app_metadata: { rol: "owner" } })).toBe(false);
    expect(isAdminClaim({ app_metadata: {} })).toBe(false);
    expect(isAdminClaim({ app_metadata: null })).toBe(false);
    expect(isAdminClaim({})).toBe(false);
    expect(isAdminClaim(null)).toBe(false);
    expect(isAdminClaim(undefined)).toBe(false);
  });
  it("kijkt niet naar user_metadata (die kan de gebruiker zelf wijzigen)", () => {
    expect(isAdminClaim({ user_metadata: { rol: "admin" } } as never)).toBe(false);
  });
});

describe("hovenierStatus", () => {
  it("laat de hovenier alleen Ontvangen, In behandeling of Klaar zien", () => {
    expect(hovenierStatus("ONTVANGEN")).toBe("Ontvangen");
    expect(hovenierStatus("WACHTLIJST")).toBe("Ontvangen");
    expect(hovenierStatus("CONCEPT")).toBe("In behandeling");
    expect(hovenierStatus("IN_REVIEW")).toBe("In behandeling");
    expect(hovenierStatus("KLAAR")).toBe("Klaar");
    expect(hovenierStatus("LIVE")).toBe("Klaar");
  });
});
