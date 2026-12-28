import { execFileSync } from "node:child_process";
import { test, expect, seed, rustig, pdokNep, eigenA } from "./fixtures";
import type { Page } from "@playwright/test";

// Per keuzegroep (hier: het materiaal van de schutting) kiest de hovenier hoe de klant kiest: kaarten, lijst of dropdown.
// Het voorbeeld wisselt direct mee; de keuze en het totaal veranderen niet.
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();
const GOUD = /2\.317,15/;

test.describe("keuzegroep: weergave", () => {
  test.use({ gebruiker: "auto" });
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });
  test.describe.configure({ mode: "serial" });

  async function openKlant(page: Page, s: ReturnType<typeof seed>["a1"]) {
    await pdokNep(page.context());
    await page.goto(`/t/${s.bedrijfSlug}/${s.tuinaanlegSlug}`);
    await rustig(page);
    await expect(async () => {
      await page.locator("#wg-adres").fill("8011AB 5");
      await page.getByRole("option").first().click({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
    await page.getByLabel(/Aantal Schutting/).fill("20");
  }

  test("de hovenier kiest Lijst en Dropdown; de klant ziet dat en het totaal blijft gelijk", async ({ page, context }, info) => {
    const mobiel = info.project.name === "mobiel";
    const s = seed()[eigenA(info.project.name)];
    const schutting = s.products[1];
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{}'::jsonb WHERE id = '${s.tools.tuinaanleg}'`);
    sql(`UPDATE "MaterialCategory" SET "displayMode" = NULL WHERE "productId" = '${schutting}'`);

    // Editor (op de telefoon via de sheet van het onderdeel): Lijst kiezen.
    await page.goto(`/dashboard/tools/${s.tools.tuinaanleg}?paneel=${encodeURIComponent(`werkzaamheid:${schutting}`)}`);
    await rustig(page);
    if (mobiel) await page.getByRole("button", { name: /Materialen en prijzen/ }).click();
    const groep = page.getByRole("radiogroup", { name: "Weergave van de keuzes" });
    await expect(groep).toBeVisible({ timeout: 15000 });
    // Zonder keuze begint het bij wat de klant nu ziet (dropdown: geen foto's, de rekentool staat in lijst).
    await expect(groep.getByRole("radio", { name: "Dropdown" })).toBeChecked();
    await groep.locator("label").filter({ hasText: "Lijst" }).click();
    await expect.poll(() => sql(`SELECT "displayMode" FROM "MaterialCategory" WHERE "productId" = '${schutting}'`), { timeout: 15000 }).toBe("list");

    // Het voorbeeld in de editor wisselt direct mee (op de computer staat het naast het paneel).
    if (!mobiel) {
      await pdokNep(context);
      const voorbeeld = page.frameLocator('iframe[title^="Voorbeeld van"]');
      await expect(async () => {
        if (await voorbeeld.getByLabel(/Aantal Schutting/).isVisible()) return;
        await voorbeeld.locator("#wg-adres").fill("8011AB 5");
        await voorbeeld.getByRole("option").first().click({ timeout: 3000 });
      }).toPass({ timeout: 30000 });
      await voorbeeld.getByLabel(/Aantal Schutting/).fill("20");
      await expect(voorbeeld.getByRole("radiogroup", { name: "Materiaal" })).toBeVisible({ timeout: 15000 });
      await groep.locator("label").filter({ hasText: "Dropdown" }).click();
      await expect(voorbeeld.locator("select").filter({ hasText: "Douglas schutting" })).toBeVisible({ timeout: 15000 });
      await groep.locator("label").filter({ hasText: "Lijst" }).click();
      await expect(voorbeeld.getByRole("radiogroup", { name: "Materiaal" })).toBeVisible({ timeout: 15000 });
    }

    // Klant: keuzerondjes, kiezen geeft het gouden totaal.
    const klant = await context.newPage();
    await openKlant(klant, s);
    const lijst = klant.getByRole("radiogroup", { name: "Materiaal" });
    await expect(lijst).toBeVisible();
    const rij = lijst.locator("label").filter({ hasText: "Douglas schutting" });
    expect((await rij.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await rij.click();
    await expect(klant.locator("body")).toContainText(GOUD);

    // De embed volgt dezelfde weergave.
    const embed = await context.newPage();
    await pdokNep(context);
    await embed.goto(`/embed/${s.tools.tuinaanleg}`);
    await rustig(embed);
    await expect(async () => {
      await embed.locator("#wg-adres").fill("8011AB 5");
      await embed.getByRole("option").first().click({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
    await embed.getByLabel(/Aantal Schutting/).fill("20");
    await expect(embed.getByRole("radiogroup", { name: "Materiaal" })).toBeVisible({ timeout: 15000 });
    await embed.close();

    // Dropdown: native select met de prijs achter de naam, dezelfde keuze, hetzelfde totaal.
    sql(`UPDATE "MaterialCategory" SET "displayMode" = 'dropdown' WHERE "productId" = '${schutting}'`);
    await klant.reload();
    await rustig(klant);
    await klant.getByLabel(/Aantal Schutting/).fill("20");
    const select = klant.locator("select").filter({ hasText: "Douglas schutting" });
    await expect(select).toBeVisible();
    await expect(select.locator("option").filter({ hasText: "Douglas schutting —" })).toHaveCount(1);
    await select.selectOption({ index: 1 });
    await expect(klant.locator("body")).toContainText(GOUD);
    await klant.close();
    sql(`UPDATE "MaterialCategory" SET "displayMode" = NULL WHERE "productId" = '${schutting}'`);
  });
});
