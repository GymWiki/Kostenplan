import { describe, expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { bestandType, leesBestand, MAX_BYTES, MAX_RIJEN } from "./bestand";

const enc = (s: string) => new TextEncoder().encode(s);

// Een minimaal .xlsx-bestand met één blad (inline strings), zodat we de Excel-route zonder schrijfbibliotheek kunnen testen.
function xlsx(rijen: (string | number)[][]): Uint8Array {
  const kolom = (i: number) => String.fromCharCode(65 + i);
  const sheet = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rijen
    .map(
      (r, ri) =>
        `<row r="${ri + 1}">${r
          .map((c, ci) => (typeof c === "number" ? `<c r="${kolom(ci)}${ri + 1}"><v>${c}</v></c>` : `<c r="${kolom(ci)}${ri + 1}" t="inlineStr"><is><t>${c}</t></is></c>`))
          .join("")}</row>`
    )
    .join("")}</sheetData></worksheet>`;
  return zipSync({
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Blad1" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
    "xl/worksheets/sheet1.xml": strToU8(sheet),
  });
}

describe("bestandType", () => {
  it("herkent xlsx aan de inhoud en weigert binaire bestanden", () => {
    expect(bestandType(xlsx([["a", "b"]]))).toBe("xlsx");
    expect(bestandType(enc("naam;prijs\nschutting;85"))).toBe("csv");
    expect(bestandType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0x01, 0x02]))).toBeNull(); // pdf met NUL-bytes
  });
});

describe("leesBestand: csv", () => {
  it("een nette lijst: kop, rijen en rijnummers", async () => {
    const r = await leesBestand(enc("Onderdeel;Eenheid;Prijs\nSchutting douglas;m1;85,50\nBestrating klinker;m2;55\n"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.ruw.kolommen).toEqual(["Onderdeel", "Eenheid", "Prijs"]);
    expect(r.ruw.rijen).toEqual([
      { bron: 2, cellen: ["Schutting douglas", "m1", "85,50"] },
      { bron: 3, cellen: ["Bestrating klinker", "m2", "55"] },
    ]);
  });

  it("een rommelig bestand: lege regels en kolommen, dubbele kopjes, BOM en stuurtekens", async () => {
    const tekst = "﻿\n\n;;;\n;Product;Product;;Prijs excl\n;Zoden\u0007 rol;;;4,95\n\n;Kunstgras 30mm;;;\n";
    const r = await leesBestand(enc(tekst));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.ruw.kolommen).toEqual(["Product", "Product (2)", "Prijs excl"]);
    expect(r.ruw.rijen.map((x) => x.cellen)).toEqual([
      ["Zoden rol", "", "4,95"],
      ["Kunstgras 30mm", "", ""],
    ]);
  });

  it("een lege of onbruikbare tekst geeft 'leeg'", async () => {
    for (const t of ["", "\n\n  \n", "alleen een regel", ";;;\n;;;\n"]) {
      const r = await leesBestand(enc(t));
      expect(r.ok, JSON.stringify(t)).toBe(false);
      if (!r.ok) expect(r.fout).toBe(t === "" ? "leeg" : "leeg");
    }
  });

  it("begrenst het aantal rijen en weigert te grote of binaire bestanden", async () => {
    const veel = "naam;prijs\n" + Array.from({ length: MAX_RIJEN + 50 }, (_, i) => `onderdeel ${i};${i}`).join("\n");
    const r = await leesBestand(enc(veel));
    expect(r.ok && r.ruw.afgekapt && r.ruw.rijen.length === MAX_RIJEN).toBe(true);
    expect(await leesBestand(new Uint8Array(MAX_BYTES + 1))).toEqual({ ok: false, fout: "te-groot" });
    expect(await leesBestand(new Uint8Array([1, 2, 0, 4]))).toEqual({ ok: false, fout: "type" });
  });
});

describe("leesBestand: xlsx", () => {
  it("leest het eerste blad, getallen worden tekst", async () => {
    const r = await leesBestand(xlsx([["Onderdeel", "Prijs"], ["Haag beuk", 12.5], ["Boom lei", 140]]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.ruw.type).toBe("xlsx");
    expect(r.ruw.kolommen).toEqual(["Onderdeel", "Prijs"]);
    expect(r.ruw.rijen.map((x) => x.cellen)).toEqual([["Haag beuk", "12.5"], ["Boom lei", "140"]]);
  });
  it("een beschadigd xlsx-bestand geeft een nette fout", async () => {
    const kapot = xlsx([["a", "b"], ["c", "d"]]).slice(0, 60);
    const r = await leesBestand(kapot);
    expect(r.ok).toBe(false);
  });
});
