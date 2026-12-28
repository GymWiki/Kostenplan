import { describe, expect, it } from "vitest";
import { ALGEMENE_VOORWAARDEN } from "./algemene-voorwaarden";
import { PRIVACYVERKLARING } from "./privacyverklaring";
import type { Blok, JuridischDocument } from "./types";

const tekstVan = (b: Blok): string[] =>
  b.k === "list" ? b.items : b.k === "def" ? b.items.flat() : b.k === "tabel" ? [...b.kop, ...b.rijen.flat()] : b.k === "clause" ? [b.nr, b.t] : [b.t];
const alleTekst = (d: JuridischDocument) => d.secties.flatMap((s) => [s.titel, ...s.blokken.flatMap(tekstVan)]).join("\n");

describe("juridische teksten", () => {
  it("gebruiken info@kostenplan.nl voor support en nergens meer pieter@kostenplan.nl", () => {
    expect(alleTekst(ALGEMENE_VOORWAARDEN)).not.toContain("pieter@kostenplan.nl");
    expect(alleTekst(PRIVACYVERKLARING)).not.toContain("pieter@kostenplan.nl");
    // Art. 1 (contactgegevens), 7.6 (opzeggen) en 18.1 (support).
    expect(alleTekst(ALGEMENE_VOORWAARDEN).match(/info@kostenplan\.nl/g)).toHaveLength(3);
  });

  it("hebben versie 1.0.2 en gaan in op 1 december 2026", () => {
    for (const d of [ALGEMENE_VOORWAARDEN, PRIVACYVERKLARING]) {
      expect(d.versie).toBe("1.0.2");
      expect(d.geldigVanaf).toEqual({ iso: "2026-12-01", tekst: "1 december 2026" });
    }
  });

  it("de algemene voorwaarden hebben artikel 1 t/m 22, de verwerkersovereenkomst artikel 1 t/m 12 en de bijlagen", () => {
    const titels = ALGEMENE_VOORWAARDEN.secties.map((s) => s.titel);
    for (let n = 1; n <= 22; n++) expect(titels.filter((t) => t.startsWith(`Artikel ${n} –`)).length, `artikel ${n}`).toBeGreaterThanOrEqual(1);
    for (const b of ["Bijlage 1 –", "Bijlage A –", "Bijlage B –", "Bijlage C –", "Bijlage 2 –"]) expect(titels.some((t) => t.startsWith(b)), b).toBe(true);
    expect(titels.filter((t) => t.startsWith("Artikel 12 –"))).toHaveLength(2);
  });

  it("alle sectie-id's zijn uniek en de privacyverklaring heeft 11 delen", () => {
    for (const d of [ALGEMENE_VOORWAARDEN, PRIVACYVERKLARING]) {
      const ids = d.secties.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(PRIVACYVERKLARING.secties).toHaveLength(11);
  });

  it("geen restanten uit de pdf (paginanummers, kop- en voetregels, auteursregel) en geen kapotte afbreking", () => {
    const t = alleTekst(ALGEMENE_VOORWAARDEN) + alleTekst(PRIVACYVERKLARING);
    expect(t).not.toMatch(/Page \d+ of \d+|@Mike|Nov 27|Dec 1, 2026/);
    expect(t).not.toMatch(/\b(e|niet)- \w/);
  });

  it("tabellen hebben op elke rij evenveel cellen als kolommen", () => {
    for (const d of [ALGEMENE_VOORWAARDEN, PRIVACYVERKLARING])
      for (const s of d.secties) for (const b of s.blokken) if (b.k === "tabel") for (const r of b.rijen) expect(r, r[0]).toHaveLength(b.kop.length);
  });
});
