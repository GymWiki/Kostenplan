import { describe, expect, it } from "vitest";
import { flagAan, flagsVoorContext } from "./feature-flags-regels";
import { TEST_ACCOUNTS, isTestSleutel, testGebruikerEmail } from "./accounts";

describe("feature flags", () => {
  const gewoon = { isTest: false, isAdmin: false };
  const test = { isTest: true, isAdmin: true };
  it("UIT staat voor niemand aan", () => {
    expect(flagAan("UIT", gewoon)).toBe(false);
    expect(flagAan("UIT", test)).toBe(false);
  });
  it("TEST staat alleen aan voor het testaccount", () => {
    expect(flagAan("TEST", gewoon)).toBe(false);
    expect(flagAan("TEST", { isTest: false, isAdmin: true })).toBe(false);
    expect(flagAan("TEST", test)).toBe(true);
  });
  it("ADMIN staat alleen aan voor beheerders", () => {
    expect(flagAan("ADMIN", gewoon)).toBe(false);
    expect(flagAan("ADMIN", { isTest: false, isAdmin: true })).toBe(true);
  });
  it("IEDEREEN staat voor elke bezoeker aan, ook zonder inlog", () => {
    expect(flagAan("IEDEREEN", gewoon)).toBe(true);
  });
  it("een onbekende vlag staat uit", () => {
    expect(flagAan(undefined, test)).toBe(false);
  });
  it("flagsVoorContext maakt een kaart per sleutel", () => {
    expect(flagsVoorContext([{ sleutel: "a", bereik: "TEST" }, { sleutel: "b", bereik: "IEDEREEN" }], gewoon)).toEqual({ a: false, b: true });
  });
});

describe("testaccounts", () => {
  it("heeft minimaal Test Pro en Test Gratis, en een lege staat", () => {
    expect(TEST_ACCOUNTS.map((a) => a.naam)).toEqual(expect.arrayContaining(["Test Pro", "Test Gratis"]));
    expect(TEST_ACCOUNTS.some((a) => !a.metData)).toBe(true);
  });
  it("kent alleen vaste sleutels", () => {
    expect(isTestSleutel("pro")).toBe(true);
    expect(isTestSleutel("../etc")).toBe(false);
  });
  it("testgebruikers hebben een adres dat nergens bezorgd kan worden", () => {
    for (const a of TEST_ACCOUNTS) expect(testGebruikerEmail(a.sleutel)).toMatch(/\.invalid$/);
  });
});
