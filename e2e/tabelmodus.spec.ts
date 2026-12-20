import { execFileSync } from "node:child_process";
import { test, expect, seed, rustig, eigenA } from "./fixtures";
import type { Locator, Page } from "@playwright/test";

// Tabelmodus: een spreadsheet-achtig overzicht van alle onderdelen, materialen en extra opties in de rekentool-editor. Dezelfde data en
// hetzelfde autosave als de visuele editor; bulkacties, plakken, import/export en undo/redo werken op dezelfde state.
const DB = process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp";
const sql = (q: string) => execFileSync("psql", [DB, "-t", "-A", "-c", q]).toString().trim();
const id = () => `tb${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

test.use({ gebruiker: "auto" });

type Opties = { bedrijf?: string; producten?: number; materialen?: number };

// Een eigen rekentool per test: de tabel raakt de gedeelde seed-rekentools niet aan.
function maakTool(companyId: string, o: Opties = {}) {
  const toolId = id();
  sql(`INSERT INTO "Tool"(id,"companyId",naam,slug) VALUES ('${toolId}','${companyId}','Tabel e2e','tabel-${toolId}')`);
  const n = o.producten ?? 0;
  const m = o.materialen ?? 50;
  const prod = (pid: string, naam: string, eenheid: string, order: number) => {
    sql(`INSERT INTO "Product"(id,naam,"updatedAt","toolId",eenheid,"order") VALUES ('${pid}','${naam}',now(),'${toolId}','${eenheid}',${order})`);
    const cat = `${pid}c`;
    sql(`INSERT INTO "MaterialCategory"(id,"productId",naam) VALUES ('${cat}','${pid}','Materiaal')`);
    return cat;
  };
  const mat = (cat: string, mid: string, naam: string, prijs: number, order: number, actief = true) =>
    sql(`INSERT INTO "MaterialOption"(id,"materialCategoryId",naam,prijs,"order",actief) VALUES ('${mid}','${cat}','${naam}',${prijs},${order},${actief})`);
  const ext = (pid: string, eid: string, naam: string, prijs: number, altijd: boolean, order: number) =>
    sql(`INSERT INTO "ExtraOption"(id,"productId",naam,prijs,altijd,"order") VALUES ('${eid}','${pid}','${naam}',${prijs},${altijd},${order})`);
  // Standaardset: Bestrating (m²) en Schutting (m).
  const a = `${toolId}a`;
  const ca = prod(a, "Bestrating", "m2", 0);
  mat(ca, `${a}1`, "Klinker", 30, 0);
  mat(ca, `${a}2`, "Tegel", 25.5, 1);
  mat(ca, `${a}3`, "Natuursteen", 0, 2, false);
  ext(a, `${a}e1`, "Afvoer oude bestrating", 12, true, 0);
  ext(a, `${a}e2`, "Zandbed", 5, false, 1);
  const b = `${toolId}b`;
  const cb = prod(b, "Schutting", "m1", 1);
  mat(cb, `${b}1`, "Hout", 40, 0);
  // Optioneel: veel onderdelen met veel materialen (prestatie en bulk).
  for (let i = 0; i < n; i++) {
    const p = `${toolId}g${i}`;
    const c = prod(p, `Groot ${String(i + 1).padStart(2, "0")}`, "m2", 10 + i);
    sql(`INSERT INTO "MaterialOption"(id,"materialCategoryId",naam,prijs,"order") SELECT '${p}m'||g, '${c}', 'Mat ${String(i + 1).padStart(2, "0")}-'||lpad(g::text,2,'0'), 10 + g, g FROM generate_series(1,${m}) g`);
  }
  return { toolId, a, b };
}
const ruim = (toolId: string) => sql(`DELETE FROM "Tool" WHERE id='${toolId}'`);
const prijsDb = (mid: string) => sql(`SELECT prijs FROM "MaterialOption" WHERE id='${mid}'`);

async function naarTabel(page: Page, info: { project: { name: string } }, toolId: string, query = "") {
  await page.goto(`/dashboard/tools/${toolId}${query}`);
  await rustig(page);
  if (info.project.name === "mobiel") await page.getByRole("radio", { name: "Tabel" }).click();
  else await page.getByRole("group", { name: /Bewerken, tabel of uitproberen/ }).getByRole("button", { name: "Tabel" }).click();
  await expect(page.getByRole("grid", { name: /Onderdelen/ })).toBeVisible();
}
async function naarBewerken(page: Page, info: { project: { name: string } }) {
  if (info.project.name === "mobiel") await page.getByRole("radio", { name: "Bewerken" }).click();
  else await page.getByRole("group", { name: /Bewerken, tabel of uitproberen/ }).getByRole("button", { name: "Bewerken" }).click();
  await expect(page.getByRole("grid", { name: /Onderdelen/ })).toHaveCount(0);
}
const rij = (page: Page, naam: string) => page.locator("[role=row][data-rij]").filter({ has: page.locator('[data-kolom="naam"]', { hasText: naam }) }).first();
const cel = (r: Locator, kolom: string) => r.locator(`[data-kolom="${kolom}"]`);
async function zet(page: Page, r: Locator, kolom: string, tekst: string, toets = "Enter") {
  // De rij via zijn sleutel vastpakken: tijdens het bewerken is de naam een invoerveld en matcht een zoekopdracht op tekst niet meer.
  const sleutel = await r.getAttribute("data-rij");
  const c = cel(page.locator(`[role=row][data-rij="${sleutel}"]`), kolom);
  await c.click();
  await page.keyboard.press("Enter");
  const veld = c.locator("input");
  await veld.fill(tekst);
  await veld.press(toets);
}
const alleOpgeslagen = (page: Page) => expect(page.getByText("Alles opgeslagen").filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });

test.describe("tabelmodus", () => {
  test("de tabel toont onderdelen, groepen, materialen en extra opties met type, eenheid, prijs, btw en zichtbaarheid", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      for (const naam of ["Bestrating", "Schutting", "Klinker", "Tegel", "Natuursteen", "Afvoer oude bestrating", "Zandbed", "Hout"]) await expect(rij(page, naam)).toBeVisible();
      // Standaard alles uitgeklapt: de prijzen staan direct in beeld, zonder aparte groepsregel "Materiaal".
      await expect(page.getByRole("button", { name: "Klap Bestrating in" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Klap Materiaal/ })).toHaveCount(0);
      await expect(cel(rij(page, "Bestrating"), "prijs")).toContainText("25,50 – 30,00");
      const klinker = rij(page, "Klinker");
      await expect(cel(klinker, "prijs")).toContainText("30,00");
      if (info.project.name !== "mobiel") {
        await expect(cel(klinker, "type")).toHaveText("Materiaal");
        await expect(cel(klinker, "eenheid")).toHaveText("per m²");
        await expect(cel(klinker, "btw")).toHaveText("21%");
        await expect(cel(rij(page, "Afvoer oude bestrating"), "type")).toHaveText("Toeslag");
        await expect(cel(rij(page, "Zandbed"), "type")).toHaveText("Extra optie");
      }
      // Een verborgen materiaal is gedimd en heeft het label.
      await expect(rij(page, "Natuursteen")).toContainText("Verborgen voor klanten");
      await expect(page.getByRole("switch", { name: "Zichtbaar voor klanten: Natuursteen" })).not.toBeChecked();
      // Inklappen
      await page.getByRole("button", { name: "Klap Schutting in" }).click();
      await expect(rij(page, "Hout")).toHaveCount(0);
      await page.getByRole("button", { name: "Klap Schutting uit" }).click();
      await expect(rij(page, "Hout")).toBeVisible();
    } finally {
      ruim(toolId);
    }
  });

  test("een wijziging in de tabel staat in de editor en het voorbeeld, en andersom", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      // Prijs met komma, naam van het onderdeel
      await zet(page, rij(page, "Klinker"), "prijs", "31,5");
      await alleOpgeslagen(page);
      await expect.poll(() => prijsDb(`${a}1`)).toBe("31.5");
      await zet(page, rij(page, "Tegel"), "prijs", "26.25");
      await expect.poll(() => prijsDb(`${a}2`)).toBe("26.25");
      await zet(page, rij(page, "Bestrating"), "naam", "Terras");
      await alleOpgeslagen(page);
      await expect.poll(() => sql(`SELECT naam FROM "Product" WHERE id='${a}'`)).toBe("Terras");
      // Naar de editor: het paneel van dit onderdeel toont dezelfde waarden (zelfde state, geen herlading).
      // Op mobiel opent de editor het onderdeel in een bottom sheet via het voorbeeld; die flow heeft eigen tests, hier alleen de desktop-route.
      test.skip(info.project.name === "mobiel", "paneel-route is desktop");
      await naarBewerken(page, info);
      await page.getByRole("button", { name: /^Onderdelen/ }).click();
      await page.getByRole("button", { name: /Terras/ }).first().click();
      await expect(page.locator('input[value="31,5"]').first()).toBeVisible({ timeout: 15000 });
      await expect(page.getByLabel("Naam").or(page.locator('input[value="Terras"]')).first()).toBeVisible();
      // En andersom: een wijziging in het paneel staat daarna in de tabel.
      const naamVeld = page.locator('input[value="Terras"]').first();
      await naamVeld.fill("Terras nieuw");
      await expect.poll(() => sql(`SELECT naam FROM "Product" WHERE id='${a}'`), { timeout: 15000 }).toBe("Terras nieuw");
      await page.getByRole("button", { name: "Terug" }).first().click().catch(() => {});
      if (info.project.name === "mobiel") await page.getByRole("radio", { name: "Tabel" }).click();
      else await page.getByRole("group", { name: /Bewerken, tabel of uitproberen/ }).getByRole("button", { name: "Tabel" }).click();
      await expect(rij(page, "Terras nieuw")).toBeVisible();
      await expect(cel(rij(page, "Klinker"), "prijs")).toContainText("31,50");
    } finally {
      ruim(toolId);
    }
  });

  test("ongeldige invoer wordt rood gemarkeerd met uitleg en niet opgeslagen", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      for (const [tekst, melding] of [["abc", /geldig bedrag/], ["-5", /onder nul/], ["", /bedrag/]] as const) {
        await zet(page, rij(page, "Klinker"), "prijs", tekst);
        await expect(cel(rij(page, "Klinker"), "prijs")).toHaveAttribute("aria-invalid", "true");
        await expect(page.getByRole("status").filter({ hasText: melding }).first()).toBeVisible();
      }
      const klinker = page.locator(`[role=row][data-rij="${await rij(page, "Klinker").getAttribute("data-rij")}"]`);
      await zet(page, klinker, "naam", "   ");
      await expect(cel(klinker, "naam")).toHaveAttribute("aria-invalid", "true");
      await page.waitForTimeout(1500);
      expect(prijsDb(`${a}1`)).toBe("30");
      expect(sql(`SELECT naam FROM "MaterialOption" WHERE id='${a}1'`)).toBe("Klinker");
      // Een geldige waarde herstelt de cel.
      await zet(page, klinker, "prijs", "35");
      await expect(cel(klinker, "prijs")).not.toHaveAttribute("aria-invalid", "true");
      await expect.poll(() => prijsDb(`${a}1`)).toBe("35");
      // Escape annuleert
      const c = cel(rij(page, "Tegel"), "prijs");
      await c.click();
      await page.keyboard.press("Enter");
      await c.locator("input").fill("99");
      await c.locator("input").press("Escape");
      await expect(c).toContainText("25,50");
    } finally {
      ruim(toolId);
    }
  });

  test("Esc, Enter, Tab en pijltjes: toetsenbordbediening", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "toetsenbord is een desktop-flow");
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      await cel(rij(page, "Klinker"), "naam").click();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      // Prijs-cel: typen start het bewerken (vervangt), Enter slaat op en gaat naar de rij eronder.
      await page.keyboard.type("33");
      await page.keyboard.press("Enter");
      await expect.poll(() => prijsDb(`${a}1`)).toBe("33");
      await page.keyboard.type("27,5");
      await page.keyboard.press("Tab");
      await expect.poll(() => prijsDb(`${a}2`)).toBe("27.5");
    } finally {
      ruim(toolId);
    }
  });

  test("bulk: prijs +10% op 50 rijen in één stap, één keer opgeslagen, en ongedaan te maken", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1, { producten: 1, materialen: 50 });
    const p = `${toolId}g0`;
    try {
      await naarTabel(page, info, toolId);
      if (info.project.name === "mobiel") await page.getByRole("button", { name: "Filters" }).click();
      await page.getByLabel("Onderdeel", { exact: true }).selectOption({ label: "Groot 01" });
      await page.getByRole("checkbox", { name: "Selecteer alle zichtbare rijen" }).click();
      await expect(page.getByText(/^5\d rijen geselecteerd$/)).toBeVisible(); // 50 materialen + het onderdeel zelf (wordt bij bulk overgeslagen)
      await page.getByRole("button", { name: "Prijs aanpassen" }).click();
      await page.getByLabel("Percentage").fill("10");
      await expect(page.getByRole("list", { name: "Voorbeeld" })).toContainText("€ 11,00 → € 12,10");
      await page.getByRole("button", { name: "Toepassen" }).click();
      await alleOpgeslagen(page);
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${p}c' AND round(prijs::numeric,2) = round((10+right(naam,2)::int)*1.1,2)`)).toBe("50");
      // Ctrl+Z maakt de hele bulk in één stap ongedaan.
      await cel(page.locator("[role=row][data-rij]").filter({ hasText: "Mat 01-01" }).first(), "naam").click();
      await page.keyboard.press("Control+z");
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${p}c' AND round(prijs::numeric,2) = round((10+right(naam,2)::int)::numeric,2)`)).toBe("50");
      await page.keyboard.press("Control+y");
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${p}c' AND round(prijs::numeric,2) = round((10+right(naam,2)::int)*1.1,2)`)).toBe("50");
    } finally {
      ruim(toolId);
    }
  });

  test("plakken uit Excel: een kolom prijzen in één keer, en een preview bij ongeldige cellen", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "plakken uit een spreadsheet is een desktop-flow");
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      const plak = (tekst: string) =>
        page.evaluate((t) => {
          const dt = new DataTransfer();
          dt.setData("text/plain", t);
          document.activeElement?.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
        }, tekst);
      await cel(rij(page, "Klinker"), "prijs").click();
      await plak("31,5\r\n26,25\r\n");
      await expect.poll(() => prijsDb(`${a}1`)).toBe("31.5");
      await expect.poll(() => prijsDb(`${a}2`)).toBe("26.25");
      // Met een ongeldige cel: eerst een preview, de geldige worden daarna geplakt.
      await cel(rij(page, "Klinker"), "prijs").click();
      await plak("40\r\nveel\r\n");
      const dialoog = page.getByRole("dialog", { name: "Plakken controleren" });
      await expect(dialoog).toBeVisible();
      await expect(dialoog).toContainText("1 cel wordt aangepast");
      await expect(dialoog.getByRole("list", { name: "Ongeldige cellen" })).toContainText("veel");
      await dialoog.getByRole("button", { name: "1 cel plakken" }).click();
      await expect.poll(() => prijsDb(`${a}1`)).toBe("40");
      expect(prijsDb(`${a}2`)).toBe("26.25");
      // Tab-gescheiden blok met naam en prijs, zoals uit Google Sheets.
      await cel(rij(page, "Klinker"), "naam").click();
      await plak("Klinker XL\t\t\t41\r\nTegel XL\t\t\t27\r\n");
      await expect.poll(() => sql(`SELECT naam||':'||prijs FROM "MaterialOption" WHERE id='${a}2'`)).toBe("Tegel XL:27");
    } finally {
      ruim(toolId);
    }
  });

  test("undo en redo voor typen, zichtbaarheid en het toevoegen/verwijderen van rijen", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      await zet(page, rij(page, "Klinker"), "prijs", "50");
      await expect.poll(() => prijsDb(`${a}1`)).toBe("50");
      await page.getByRole("button", { name: "Ongedaan maken (Ctrl+Z)" }).click();
      await expect.poll(() => prijsDb(`${a}1`)).toBe("30");
      await page.getByRole("button", { name: "Opnieuw (Ctrl+Y)" }).click();
      await expect.poll(() => prijsDb(`${a}1`)).toBe("50");
      // Zichtbaarheid
      await page.getByRole("switch", { name: "Zichtbaar voor klanten: Klinker" }).click();
      await expect.poll(() => sql(`SELECT actief FROM "MaterialOption" WHERE id='${a}1'`)).toBe("f");
      await page.getByRole("button", { name: "Ongedaan maken (Ctrl+Z)" }).click();
      await expect.poll(() => sql(`SELECT actief FROM "MaterialOption" WHERE id='${a}1'`)).toBe("t");
      // Rij toevoegen en weer ongedaan maken
      const voor = sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c'`);
      await page.getByRole("button", { name: "Toevoegen" }).click();
      await page.getByRole("menuitem", { name: "Materiaal" }).click();
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c'`)).toBe(String(Number(voor) + 1));
      await page.getByRole("button", { name: "Ongedaan maken (Ctrl+Z)" }).click();
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c'`)).toBe(voor);
      // Dupliceren en verwijderen met bevestiging
      await rij(page, "Tegel").getByRole("button", { name: /Meer acties voor Tegel/ }).click();
      await page.getByRole("menuitem", { name: "Dupliceren" }).click();
      await expect(rij(page, "Tegel (kopie)")).toBeVisible();
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c' AND naam='Tegel (kopie)'`)).toBe("1");
      await rij(page, "Tegel (kopie)").getByRole("button", { name: /Meer acties voor/ }).click();
      await page.getByRole("menuitem", { name: "Verwijderen" }).click();
      const bevestig = page.getByRole("dialog", { name: "Rijen verwijderen?" });
      await expect(bevestig).toBeVisible();
      await bevestig.getByRole("button", { name: "Verwijderen" }).click();
      await expect(rij(page, "Tegel (kopie)")).toHaveCount(0);
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c' AND naam='Tegel (kopie)'`)).toBe("0");
    } finally {
      ruim(toolId);
    }
  });

  test("filter en zoeken, daarna een bulkactie alleen op de gefilterde rijen", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      if (info.project.name === "mobiel") await page.getByRole("button", { name: "Filters" }).click();
      await page.getByLabel("Zichtbaar voor klanten", { exact: true }).selectOption("nee");
      await expect(rij(page, "Natuursteen")).toBeVisible();
      await expect(rij(page, "Klinker")).toHaveCount(0);
      await page.getByRole("checkbox", { name: "Selecteer alle zichtbare rijen" }).click();
      await page.getByRole("button", { name: "Zichtbaar", exact: true }).click();
      await expect.poll(() => sql(`SELECT actief FROM "MaterialOption" WHERE id='${a}3'`)).toBe("t");
      expect(sql(`SELECT actief FROM "MaterialOption" WHERE id='${a}1'`)).toBe("t");
      // Prijs ontbreekt + type
      await page.getByLabel("Zichtbaar voor klanten", { exact: true }).selectOption("alle");
      await page.getByLabel("Prijs ontbreekt").click();
      await expect(rij(page, "Natuursteen")).toBeVisible();
      await expect(rij(page, "Klinker")).toHaveCount(0);
      await page.getByLabel("Prijs ontbreekt").click();
      await page.getByLabel("Type", { exact: true }).selectOption("toeslag");
      await expect(rij(page, "Afvoer oude bestrating")).toBeVisible();
      await expect(rij(page, "Zandbed")).toHaveCount(0);
      await page.getByLabel("Type", { exact: true }).selectOption("");
      await page.getByLabel("Zoeken op naam").fill("hout");
      await expect(rij(page, "Hout")).toBeVisible();
      await expect(rij(page, "Klinker")).toHaveCount(0);
      // Sorteren op prijs (aflopend)
      await page.getByLabel("Zoeken op naam").fill("");
      await page.getByRole("button", { name: "Sorteer op prijs" }).click();
      await page.getByRole("button", { name: "Sorteer op prijs" }).click();
      await expect(page.getByRole("columnheader", { name: /sorteer op prijs/i })).toHaveAttribute("aria-sort", "descending");
    } finally {
      ruim(toolId);
    }
  });

  test("snel wisselen tussen Tabel en Bewerken tijdens het opslaan verliest niets en maakt geen dubbele rijen", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      const voor = sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c'`);
      for (let i = 0; i < 3; i++) {
        await page.getByRole("button", { name: "Toevoegen" }).click();
        await page.getByRole("menuitem", { name: "Materiaal" }).click();
        const naamVeld = page.getByRole("textbox", { name: /^Naam van/ });
        await naamVeld.fill(`Snel ${i}`);
        await naamVeld.press("Enter");
        await naarBewerken(page, info);
        if (info.project.name === "mobiel") await page.getByRole("radio", { name: "Tabel" }).click();
        else await page.getByRole("group", { name: /Bewerken, tabel of uitproberen/ }).getByRole("button", { name: "Tabel" }).click();
        await expect(page.getByRole("grid", { name: /Onderdelen/ })).toBeVisible();
      }
      await alleOpgeslagen(page);
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c'`)).toBe(String(Number(voor) + 3));
      expect(sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c' AND naam LIKE 'Snel %'`)).toBe("3");
      await page.reload();
      await rustig(page);
      expect(sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c'`)).toBe(String(Number(voor) + 3));
    } finally {
      ruim(toolId);
    }
  });

  test("grote dataset: 600+ rijen blijven snel en worden gevirtualiseerd", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1, { producten: 12, materialen: 50 });
    try {
      await naarTabel(page, info, toolId);
      await expect(page.getByText(/6\d\d regels/).first()).toBeVisible();
      const gerenderd = await page.locator("[role=row][data-rij]").count();
      expect(gerenderd).toBeLessThan(120);
      // Naar de laatste rij scrollen en bewerken.
      const scherm = page.locator("[data-tabel-raster]");
      await scherm.evaluate((el) => (el.scrollTop = el.scrollHeight));
      const laatste = rij(page, "Mat 12-50");
      await expect(laatste).toBeVisible();
      await zet(page, laatste, "prijs", "99");
      await alleOpgeslagen(page);
      await expect.poll(() => sql(`SELECT prijs FROM "MaterialOption" WHERE naam='Mat 12-50' AND "materialCategoryId" LIKE '${toolId}%'`)).toBe("99");
      // Zoeken blijft snel.
      const t0 = Date.now();
      await page.getByLabel("Zoeken op naam").fill("Mat 05-07").catch(async () => {
        await page.getByRole("button", { name: "Filters" }).click();
        await page.getByLabel("Zoeken op naam").fill("Mat 05-07");
      });
      await expect(rij(page, "Mat 05-07")).toBeVisible();
      expect(Date.now() - t0).toBeLessThan(3000);
    } finally {
      ruim(toolId);
    }
  });

  test("export en import: preview met nieuw, gewijzigd en fouten voordat er iets verandert", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "bestanden kiezen is een desktop-flow");
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      const [download] = await Promise.all([page.waitForEvent("download"), (async () => {
        await page.getByRole("button", { name: "Importeren en exporteren" }).click();
        await page.getByRole("menuitem", { name: /Exporteren/ }).click();
      })()]);
      const pad = await download.path();
      const csv = (await import("node:fs")).readFileSync(pad, "utf8");
      expect(csv.startsWith("\uFEFFId;Onderdeel;Soort;Naam")).toBe(true);
      expect(csv).toContain(`${a}1;Bestrating;Materiaal;Klinker;per m²;30,00`);
      // Import: één wijziging, één nieuwe regel, twee fouten.
      const nieuw = [
        "Id;Onderdeel;Soort;Naam;Prijs",
        `${a}1;Bestrating;Materiaal;Klinker;35,00`,
        `;Bestrating;Materiaal;Rood klinker;28`,
        `${a}2;Bestrating;Materiaal;Tegel;veel`,
        `;Bestaatniet;Materiaal;X;1`,
      ].join("\r\n");
      await page.getByRole("button", { name: "Importeren en exporteren" }).click();
      const [kiezer] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("menuitem", { name: /Importeren/ }).click()]);
      await kiezer.setFiles({ name: "prijzen.csv", mimeType: "text/csv", buffer: Buffer.from("\uFEFF" + nieuw) });
      const dialoog = page.getByRole("dialog", { name: "Import controleren" });
      await expect(dialoog).toContainText("1 nieuw, 1 gewijzigd");
      await expect(dialoog.getByRole("region", { name: "Fouten" })).toContainText("Regel 4");
      await expect(dialoog.getByRole("region", { name: "Fouten" })).toContainText("Regel 5");
      // Nog niets toegepast
      expect(prijsDb(`${a}1`)).toBe("30");
      await dialoog.getByRole("button", { name: "2 regels toepassen" }).click();
      await expect.poll(() => prijsDb(`${a}1`)).toBe("35");
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c' AND naam='Rood klinker' AND prijs=28`)).toBe("1");
      expect(prijsDb(`${a}2`)).toBe("25.5");
    } finally {
      ruim(toolId);
    }
  });

  test("verplaatsen naar een ander onderdeel en kolommen verbergen", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "desktop-flow");
    const s = seed()[eigenA(info.project.name)];
    const { toolId, a, b } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      await page.getByRole("checkbox", { name: "Selecteer Tegel" }).click();
      await page.getByRole("button", { name: "Verplaatsen naar…" }).click();
      await page.getByLabel("Naar onderdeel").selectOption({ label: "Schutting" });
      await page.getByRole("button", { name: "Verplaatsen", exact: true }).click();
      await alleOpgeslagen(page);
      await expect.poll(() => sql(`SELECT count(*) FROM "MaterialOption" mo JOIN "MaterialCategory" mc ON mc.id=mo."materialCategoryId" WHERE mc."productId"='${b}' AND mo.naam='Tegel'`)).toBe("1");
      expect(sql(`SELECT count(*) FROM "MaterialOption" WHERE "materialCategoryId"='${a}c' AND naam='Tegel'`)).toBe("0");
      await page.getByRole("button", { name: "Kolommen" }).click();
      await page.getByRole("menuitemcheckbox", { name: "Btw" }).click();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("columnheader", { name: "Btw" })).toHaveCount(0);
    } finally {
      ruim(toolId);
    }
  });

  test("mobiel 375px: geen horizontale paginascroll, naamkolom blijft zichtbaar bij zijwaarts scrollen", async ({ page }, info) => {
    test.skip(info.project.name !== "mobiel", "alleen mobiel");
    await page.setViewportSize({ width: 375, height: 812 });
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      const breedte = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(breedte).toBeLessThanOrEqual(375);
      const raster = page.locator("[data-tabel-raster]");
      const naamVoor = await cel(rij(page, "Klinker"), "naam").boundingBox();
      await raster.evaluate((el) => (el.scrollLeft = 300));
      const naamNa = await cel(rij(page, "Klinker"), "naam").boundingBox();
      expect(Math.abs((naamNa?.x ?? 0) - (naamVoor?.x ?? 0))).toBeLessThan(2);
      // Bewerken werkt met aanraken
      await raster.evaluate((el) => (el.scrollLeft = 0));
      // Playwright scrolt de cel onder de vaste naamkolom; een gebruiker scrolt zelf. Daarom de tik rechtstreeks op de cel.
      const klinker = page.locator(`[role=row][data-rij="${await rij(page, "Klinker").getAttribute("data-rij")}"]`);
      await cel(klinker, "prijs").dispatchEvent("click");
      await cel(klinker, "prijs").focus();
      await page.keyboard.press("Enter");
      await cel(klinker, "prijs").locator("input").fill("32");
      await cel(klinker, "prijs").locator("input").press("Enter");
      await alleOpgeslagen(page);
    } finally {
      ruim(toolId);
    }
  });
});

test.describe("tabelmodus namens een klant", () => {
  test.use({ gebruiker: "admin" });
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

  test("een beheerder die namens een klant werkt: één auditregel voor een bulkactie", async ({ page }) => {
    const b = seed().b;
    const { toolId, a } = maakTool(b.company1);
    try {
      await page.goto(`/admin/klanten/${b.company1}`);
      await page.getByRole("row", { name: /Tabel e2e/ }).getByRole("button", { name: "Open editor" }).click();
      await expect(page).toHaveURL(new RegExp(`/dashboard/tools/${toolId}`));
      await rustig(page);
      await page.getByRole("group", { name: /Bewerken, tabel of uitproberen/ }).getByRole("button", { name: "Tabel" }).click();
      await expect(page.locator("[data-admin-banner]")).toBeVisible();
      await page.getByRole("checkbox", { name: "Selecteer alle zichtbare rijen" }).click();
      await page.getByRole("button", { name: "Prijs aanpassen" }).click();
      await page.getByLabel("Percentage").fill("10");
      await page.getByRole("button", { name: "Toepassen" }).click();
      await alleOpgeslagen(page);
      await expect.poll(() => prijsDb(`${a}1`)).toBe("33");
      await expect
        .poll(() => sql(`SELECT count(*) FROM "AdminAuditLog" WHERE "companyId"='${b.company1}' AND actie='bulk-update'`), { timeout: 10000 })
        .toBe("1");
      // Geen per-rij-regels voor dit bulkverzoek
      expect(sql(`SELECT count(*) FROM "AdminAuditLog" WHERE "companyId"='${b.company1}' AND model IN ('MaterialOption','ExtraOption')`)).toBe("0");
    } finally {
      ruim(toolId);
      sql(`DELETE FROM "AdminAuditLog" WHERE "companyId"='${b.company1}'`);
    }
  });
});

test.describe("tabelmodus: rustige, volle-breedte weergave", () => {
  const formaten = [
    { naam: "iPad staand", b: 768, h: 1024 },
    { naam: "iPad liggend", b: 1024, h: 768 },
    { naam: "desktop", b: 1440, h: 900 },
  ];
  const geenHorizontaleScroll = (page: Page) =>
    page.locator("[data-tabel-raster]").evaluate((el) => ({ scroll: el.scrollWidth, breed: el.clientWidth, top: el.getBoundingClientRect().top }));

  for (const f of formaten) {
    test(`${f.naam} (${f.b}px): prijzen direct zichtbaar, geen horizontale scroll, tabel begint bovenaan, voorbeeld verborgen`, async ({ page }, info) => {
      test.skip(info.project.name === "mobiel", "formaten worden hier zelf gezet");
      await page.setViewportSize({ width: f.b, height: f.h });
      const s = seed()[eigenA(info.project.name)];
      const { toolId } = maakTool(s.company1);
      try {
        await naarTabel(page, info, toolId);
        await expect(cel(rij(page, "Klinker"), "prijs")).toContainText("30,00");
        await expect(cel(rij(page, "Hout"), "prijs")).toContainText("40,00");
        const m = await geenHorizontaleScroll(page);
        expect(m.scroll).toBeLessThanOrEqual(m.breed + 1);
        expect(m.top).toBeLessThan(200); // toolbar is één compacte rij
        await expect(page.locator('iframe[title^="Voorbeeld van"]')).toBeHidden();
        await expect(cel(rij(page, "Klinker"), "actief").getByRole("switch")).toBeVisible();
      } finally {
        ruim(toolId);
      }
    });
  }

  test("300 regels (6 onderdelen) op iPad staand: geen horizontale scroll, gevirtualiseerd, bewerken werkt", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "desktop/tablet");
    await page.setViewportSize({ width: 768, height: 1024 });
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1, { producten: 6, materialen: 50 });
    try {
      await naarTabel(page, info, toolId);
      const m = await geenHorizontaleScroll(page);
      expect(m.scroll).toBeLessThanOrEqual(m.breed + 1);
      expect(await page.locator("[role=row][data-rij]").count()).toBeLessThan(80);
      await zet(page, rij(page, "Mat 01-02"), "prijs", "77");
      await expect.poll(() => sql(`SELECT prijs FROM "MaterialOption" WHERE naam='Mat 01-02' AND "materialCategoryId" LIKE '${toolId}%'`)).toBe("77");
    } finally {
      ruim(toolId);
    }
  });

  test("alles in-/uitklappen met één knop, en de keuze blijft per rekentool bewaard", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      await expect(rij(page, "Klinker")).toBeVisible();
      await page.getByRole("button", { name: "Alles in-/uitklappen" }).click();
      await expect(rij(page, "Klinker")).toHaveCount(0);
      await expect(rij(page, "Bestrating")).toBeVisible();
      // Naar de editor en terug, en een verse paginalading: nog steeds ingeklapt.
      await naarBewerken(page, info);
      if (info.project.name === "mobiel") await page.getByRole("radio", { name: "Tabel" }).click();
      else await page.getByRole("group", { name: /Bewerken, tabel of uitproberen/ }).getByRole("button", { name: "Tabel" }).click();
      await expect(rij(page, "Klinker")).toHaveCount(0);
      await naarTabel(page, info, toolId);
      await expect(rij(page, "Klinker")).toHaveCount(0);
      await page.getByRole("button", { name: "Alles in-/uitklappen" }).click();
      await expect(rij(page, "Klinker")).toBeVisible();
    } finally {
      ruim(toolId);
    }
  });

  test("het voorbeeld is optioneel: standaard verborgen, met de knop Voorbeeld als overlay", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "desktop/tablet");
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      const iframe = page.locator('iframe[title^="Voorbeeld van"]');
      await expect(iframe).toBeHidden();
      await page.getByRole("button", { name: "Voorbeeld" }).click();
      await expect(iframe).toBeVisible();
      await page.getByRole("button", { name: "Voorbeeld sluiten" }).click();
      await expect(iframe).toBeHidden();
    } finally {
      ruim(toolId);
    }
  });

  test("een ontbrekende prijs is duidelijk gemarkeerd en te filteren", async ({ page }, info) => {
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      await expect(cel(rij(page, "Natuursteen"), "prijs").locator('[title="Prijs ontbreekt"]')).toBeVisible();
      await expect(cel(rij(page, "Klinker"), "prijs").locator('[title="Prijs ontbreekt"]')).toHaveCount(0);
      if (info.project.name === "mobiel") await page.getByRole("button", { name: "Filters" }).click();
      await page.getByRole("button", { name: "Prijs ontbreekt" }).click();
      await expect(rij(page, "Natuursteen")).toBeVisible();
      await expect(rij(page, "Klinker")).toHaveCount(0);
    } finally {
      ruim(toolId);
    }
  });

  test("telefoon 375px: een compacte lijst met naam, prijs en schakelaar, zonder horizontale scroll", async ({ page }, info) => {
    test.skip(info.project.name !== "mobiel", "alleen telefoon");
    await page.setViewportSize({ width: 375, height: 812 });
    const s = seed()[eigenA(info.project.name)];
    const { toolId } = maakTool(s.company1);
    try {
      await naarTabel(page, info, toolId);
      const m = await geenHorizontaleScroll(page);
      expect(m.scroll).toBeLessThanOrEqual(m.breed + 1);
      const klinker = rij(page, "Klinker");
      await expect(cel(klinker, "naam")).toContainText("per m²"); // eenheid onder de naam
      await expect(cel(klinker, "prijs")).toContainText("30,00");
      await expect(klinker.getByRole("switch")).toBeVisible();
      await expect(page.getByRole("columnheader", { name: /sorteer op btw/i })).toHaveCount(0);
    } finally {
      ruim(toolId);
    }
  });
});
