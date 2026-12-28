import { describe, expect, it } from "vitest";
import { adresUitSnapshot } from "./nieuw";

const locatie = { postcode: "8011AB", huisnummer: "5", toevoeging: "", straat: "Voorstraat", plaats: "Zwolle", lat: 52.5, lon: 6.1, afstandKm: 0.6, binnenWerkgebied: true, markeringen: [], gecontroleerd: true };

describe("adresUitSnapshot", () => {
  it("neemt het adres uit de aanvraag over", () => {
    expect(adresUitSnapshot({ locatie })).toEqual({ straat: "Voorstraat 5", postcode: "8011 AB", plaats: "Zwolle" });
  });
  it("neemt de toevoeging mee", () => {
    expect(adresUitSnapshot({ locatie: { ...locatie, toevoeging: "A" } }).straat).toBe("Voorstraat 5 A");
  });
  it("geeft een leeg adres zonder (gevonden) adres", () => {
    expect(adresUitSnapshot({})).toEqual({ straat: "", postcode: "", plaats: "" });
    expect(adresUitSnapshot({ locatie: { ...locatie, straat: "" } }).plaats).toBe("");
    expect(adresUitSnapshot(null).straat).toBe("");
  });
});
