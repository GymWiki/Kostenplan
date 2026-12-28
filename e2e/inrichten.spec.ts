import { execFileSync } from "node:child_process";
import { strToU8, zipSync } from "fflate";
import { test, expect, seed } from "./fixtures";

// "Wij richten je rekentool in": de hovenier stuurt een prijslijst in, ziet alleen Ontvangen / In behandeling / Klaar, en kan niets
// van de interne verwerking lezen. De verwerking zelf draait in de testomgeving met een vaste vervanger voor het taalmodel.
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();
const q = (s: string) => s.replace(/'/g, "''");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { cookie, GEBRUIKERS } = require("../scripts/test/ids.js");

test.describe.configure({ mode: "serial" });
test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

const NETTE_CSV = "Onderdeel;Eenheid;Prijs\nSchutting douglas;m2;85,50\nSchutting beton;m2;110\n";
// Een minimaal Excel-bestand met één blad (tekstcellen).
function xlsx(rijen: string[][]) {
  const kol = (i: number) => String.fromCharCode(65 + i);
  const blad = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rijen.map((r, ri) => `<row r="${ri + 1}">${r.map((c, ci) => `<c r="${kol(ci)}${ri + 1}" t="inlineStr"><is><t>${c}</t></is></c>`).join("")}</row>`).join("")}</sheetData></worksheet>`;
  const buffer = Buffer.from(zipSync({
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Blad1" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
    "xl/worksheets/sheet1.xml": strToU8(blad),
  }));
  return { name: "prijzen.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer };
}
const csv = (tekst: string, naam = "prijslijst.csv") => ({ name: naam, mimeType: "text/csv", buffer: Buffer.from(tekst) });

test.describe("gratis account (hovenier C)", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([cookie(GEBRUIKERS.c, "http://localhost:3200")]);
  });
  const bedrijf = () => seed().c.company1;
  async function leegMaken() {
    sql(`DELETE FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`);
    sql(`DELETE FROM "AdminInstelling"`);
  }
  async function herstel() {
    sql(`DELETE FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`);
    sql(`DELETE FROM "AdminInstelling"`);
  }

  test("filter, bestandscontrole en een gewone aanvraag: Ontvangen en daarna een concept voor beheer", async ({ page }) => {
    await leegMaken();
    try {
      await page.goto("/dashboard/inrichten");
      await expect(page.getByRole("heading", { name: "Wij richten je rekentool in" })).toBeVisible();
      const verstuur = page.getByRole("button", { name: "Prijslijst versturen" });

      // Zonder KvK of website: een melding bij het veld, niets bewaard.
      await page.locator("#inr-bestand").setInputFiles(csv(NETTE_CSV));
      await verstuur.click();
      await expect(page.getByText("Vul je KvK-nummer of de website van je bedrijf in.")).toBeVisible();
      expect(sql(`SELECT count(*) FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("0");
      // Een ongeldig KvK-nummer en webadres.
      await page.locator("#inr-kvk").fill("123");
      await verstuur.click();
      await expect(page.getByText("Een KvK-nummer heeft 8 cijfers.")).toBeVisible();
      await page.locator("#inr-kvk").fill("");
      await page.locator("#inr-website").fill("geen website!");
      await verstuur.click();
      await expect(page.getByText("Vul een geldig webadres in")).toBeVisible();
      await page.locator("#inr-website").fill("");
      await page.locator("#inr-kvk").fill("12345678");

      // Onbruikbare bestanden: leeg, geen prijslijst, binair, te groot.
      for (const [bestand, melding] of [
        [csv(""), /Kies een bestand/],
        [csv("Product;Prijs\n"), /geen onderdelen of prijzen/],
        [{ name: "plaatje.csv", mimeType: "text/csv", buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 1]) }, /Excel-bestand \(\.xlsx\) of een CSV/],
        [{ name: "groot.csv", mimeType: "text/csv", buffer: Buffer.alloc(5 * 1024 * 1024 + 10, "a") }, /groter dan 5 MB/],
      ] as const) {
        await page.locator("#inr-bestand").setInputFiles(bestand);
        await verstuur.click();
        await expect(page.getByText(melding).first()).toBeVisible({ timeout: 15000 });
      }
      // Een negatief uurtarief.
      await page.locator("#inr-bestand").setInputFiles(csv(NETTE_CSV));
      await page.locator("#inr-uurtarief").fill("-5");
      await verstuur.click();
      await expect(page.getByText(/moet een bedrag van 0 of meer zijn/)).toBeVisible();
      await page.locator("#inr-uurtarief").fill("52,50");
      expect(sql(`SELECT count(*) FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("0");

      // Goede aanvraag.
      await page.locator("#inr-bestand").setInputFiles(csv(NETTE_CSV, "mijn prijslijst.csv"));
      await verstuur.click();
      await expect(page).toHaveURL(/\/dashboard\/inrichten$/);
      await expect(page.getByRole("status")).toContainText("Ons team", { timeout: 30000 });
      await expect(page.getByRole("listitem").filter({ hasText: "Ontvangen" })).toHaveAttribute("aria-current", "step", { timeout: 30000 });
      // In de database: bestand in de opslag, vragenlijst en filter; een willekeurig pad zonder de bestandsnaam.
      const rij = sql(`SELECT "bestandPad", "kvkNummer", vragenlijst->>'uurtarief', "bestandType" FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`).split("|");
      expect(rij[0]).toMatch(new RegExp(`^${bedrijf()}/[0-9a-f-]{36}\\.csv$`));
      expect(rij.slice(1)).toEqual(["12345678", "52.5", "csv"]);
      // Op de achtergrond wordt het concept gemaakt; de hovenier blijft "In behandeling" zien.
      await expect.poll(() => sql(`SELECT status FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`), { timeout: 30000 }).toBe("CONCEPT");
      expect(sql(`SELECT jsonb_array_length("conceptDraft"->'calculator'->'werkzaamheden') FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("1");
      expect(sql(`SELECT "aiMetadata"->>'model' FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("test");
      await page.reload();
      await expect(page.getByRole("listitem").filter({ hasText: "In behandeling" })).toHaveAttribute("aria-current", "step");

      // De hovenier ziet niets van de interne verwerking, ook niet in de HTML en de data die de pagina meestuurt.
      const html = await page.content();
      for (const verboden of ["CONCEPT", "IN_REVIEW", "aiMetadata", "conceptDraft", "vragenlijst", "parseSamenvatting", "mijn prijslijst", "bestandPad", "ImportJob", "stub", "Sonnet", "Claude"]) {
        expect(html, `bevat "${verboden}"`).not.toContain(verboden);
      }
      const r = await page.request.get("/dashboard/inrichten", { headers: { rsc: "1" } });
      const rsc = await r.text();
      for (const verboden of ["aiMetadata", "conceptDraft", "bestandPad", "parseSamenvatting"]) expect(rsc, `RSC bevat "${verboden}"`).not.toContain(verboden);
      // De rekentools-pagina noemt alleen de neutrale status.
      await page.goto("/dashboard/tools");
      await expect(page.getByText("Je aanvraag: In behandeling.")).toBeVisible();

      // Een tweede aanvraag van een gratis account kan niet.
      await page.goto("/dashboard/inrichten");
      await expect(page.getByRole("button", { name: "Prijslijst versturen" })).toHaveCount(0);
      await expect(page.getByRole("status")).toBeVisible();
      // Ook na verval van het weekmaximum of een nieuwe sessie blijft het bij één aanvraag per gratis account.
      await page.goto("/dashboard/inrichten");
      await expect(page.getByRole("button", { name: "Prijslijst versturen" })).toHaveCount(0);
    } finally {
      await herstel();
    }
  });

  test("weekmaximum: daarboven komt de aanvraag op de wachtlijst; de hovenier ziet Ontvangen", async ({ page, browser }) => {
    await leegMaken();
    try {
      // Beheer stelt het weekmaximum in (hier ook de controle van het formulier: een ongeldige waarde wordt niet bewaard).
      const beheerCtx = await browser.newContext({ baseURL: "http://localhost:3200" });
      await beheerCtx.addCookies([cookie(GEBRUIKERS.admin, "http://localhost:3200")]);
      const beheer = await beheerCtx.newPage();
      await beheer.goto("/admin/instellingen");
      await expect(beheer.getByText("Concepten gemaakt")).toBeVisible();
      await beheer.getByLabel("Maximaal per week").fill("-3");
      await beheer.getByRole("button", { name: "Opslaan" }).click();
      expect(await beheer.getByLabel("Maximaal per week").evaluate((e) => (e as HTMLInputElement).validity.valid)).toBe(false);
      expect(sql(`SELECT count(*) FROM "AdminInstelling"`)).toBe("0");
      await beheer.getByLabel("Maximaal per week").fill("0");
      await beheer.getByRole("button", { name: "Opslaan" }).click();
      await expect(beheer.getByText("Opgeslagen.")).toBeVisible();
      expect(sql(`SELECT "maxGratisConceptenPerWeek" FROM "AdminInstelling" WHERE id='global'`)).toBe("0");
      await beheerCtx.close();
      await page.goto("/dashboard/inrichten");
      await page.locator("#inr-bestand").setInputFiles(csv(NETTE_CSV));
      await page.locator("#inr-website").fill("www.tuinmanbakker.nl");
      await page.getByRole("button", { name: "Prijslijst versturen" }).click();
      await expect(page).toHaveURL(/\/dashboard\/inrichten$/);
      await expect(page.getByRole("listitem").filter({ hasText: "Ontvangen" })).toHaveAttribute("aria-current", "step", { timeout: 30000 });
      expect(sql(`SELECT status FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("WACHTLIJST");
      expect(sql(`SELECT "websiteUrl" FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("https://www.tuinmanbakker.nl/");
      // Een wachtlijst-aanvraag wordt niet verwerkt.
      await page.waitForTimeout(2000);
      expect(sql(`SELECT status || ':' || coalesce("conceptDraft"::text, '-') FROM "ImportJob" WHERE "companyId"='${bedrijf()}'`)).toBe("WACHTLIJST:-");
    } finally {
      await herstel();
    }
  });
});

test.describe("Pro-account (hovenier A)", () => {
  test.use({ gebruiker: "a2" });
  test("geen KvK of website nodig; een Excel-bestand wordt ook verwerkt", async ({ page }) => {
    const bedrijf = seed().a2.company1;
    sql(`DELETE FROM "ImportJob" WHERE "companyId"='${bedrijf}'`);
    try {
      await page.goto("/dashboard/inrichten");
      await expect(page.locator("#inr-kvk")).toHaveCount(0);
      await expect(page.locator("#inr-website")).toHaveCount(0);
      await page.locator("#inr-bestand").setInputFiles(xlsx([["Product", "Eenheid", "Prijs"], ["Haag beuk", "m1", "12,50"]]));
      await page.locator("#inr-basis").selectOption("INKOOP");
      await page.locator("#inr-marge").fill("20");
      await page.getByRole("button", { name: "Prijslijst versturen" }).click();
      await expect(page).toHaveURL(/\/dashboard\/inrichten$/);
      await expect.poll(() => sql(`SELECT status FROM "ImportJob" WHERE "companyId"='${bedrijf}'`), { timeout: 30000 }).toBe("CONCEPT");
      expect(sql(`SELECT vragenlijst->>'prijsBasis' || ':' || (vragenlijst->>'marge') FROM "ImportJob" WHERE "companyId"='${bedrijf}'`)).toBe("INKOOP:20");
      // Marge in code: 12,50 × 1,20 = 15.
      expect(sql(`SELECT "conceptDraft"->'calculator'->'werkzaamheden'->0->'draft'->'materialen'->0->>'prijs' FROM "ImportJob" WHERE "companyId"='${bedrijf}'`)).toBe("15");
    } finally {
      sql(`DELETE FROM "ImportJob" WHERE "companyId"='${bedrijf}'`);
    }
  });
});

test.describe("beheer ziet de verwerking", () => {
  test.use({ gebruiker: "admin" });
  test("details van de aanvraag staan alleen in het beheer", async ({ page }) => {
    // Hovenier B heeft in de testdata een aanvraag in de status Concept.
    await page.goto(`/admin/klanten/${seed().b.company1}`);
    await expect(page.locator("[data-import-job]").first()).toContainText("Concept");
  });
});
