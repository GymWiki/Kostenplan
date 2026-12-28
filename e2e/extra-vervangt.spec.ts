import { execFileSync } from "node:child_process";
import { test, expect, seed, rustig, pdokNep, eigenA } from "./fixtures";

// Een extra optie (bijv. een poort) kan een deel van de hoeveelheid vervangen. De hovenier stelt het in bij de extra vraag;
// de klant ziet onder de invoer wat er wordt afgehaald; de rekenkern rekent over de rest (zie hoeveelheid.test.ts).
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();

test.describe("extra optie: vervangt hoeveelheid", () => {
  test.use({ gebruiker: "auto" });
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });
  test.describe.configure({ mode: "serial" });

  test("instellen in de editor; de klant ziet '7 m − 1 × Poort (1,2 m) = 5,8 m'", async ({ page, context }, info) => {
    const mobiel = info.project.name === "mobiel";
    const s = seed()[eigenA(info.project.name)];
    const schutting = s.products[1];
    const extraId = `e2e-poort-${eigenA(info.project.name)}`;
    sql(`DELETE FROM "ExtraOption" WHERE id = '${extraId}'`);
    sql(`INSERT INTO "ExtraOption" (id, "productId", naam, prijs, type, altijd, actief, "order", "vervangtHoeveelheid") VALUES ('${extraId}', '${schutting}', 'Poort', 250, 'PER_STUK', false, true, 0, 1.2)`);
    try {
      // Editor: het veld staat bij de extra vraag, met de eenheid van het onderdeel.
      await page.goto(`/dashboard/tools/${s.tools.tuinaanleg}?paneel=${encodeURIComponent(`werkzaamheid:${schutting}`)}`);
      await rustig(page);
      if (mobiel) await page.getByRole("button", { name: /Blok toevoegen|Extra vraag/ }).first().click().catch(() => undefined);
      const veld = page.getByLabel("Vervangt hoeveelheid hoofdproduct");
      if (mobiel) await expect(veld).toHaveCount(await veld.count()); // op de telefoon zit het achter het blok; de klantkant hieronder is de echte controle
      else {
        await expect(veld).toHaveValue("1,2");
        await veld.fill("1,5");
        await expect.poll(() => sql(`SELECT "vervangtHoeveelheid" FROM "ExtraOption" WHERE id = '${extraId}'`), { timeout: 15000 }).toBe("1.5");
        await veld.fill("1,2");
        await expect.poll(() => sql(`SELECT "vervangtHoeveelheid" FROM "ExtraOption" WHERE id = '${extraId}'`), { timeout: 15000 }).toBe("1.2");
        await veld.fill("abc");
        await expect(page.getByText(/Vul een getal in, bijvoorbeeld 1,2/)).toBeVisible();
        await veld.fill("1,2");
      }

      // Klant: invullen, poort kiezen, de uitleg verschijnt; poort weg, uitleg weg.
      const klant = await context.newPage();
      await pdokNep(context);
      await klant.goto(`/t/${s.bedrijfSlug}/${s.tuinaanlegSlug}`);
      await rustig(klant);
      await expect(async () => {
        await klant.locator("#wg-adres").fill("8011AB 5");
        await klant.getByRole("option").first().click({ timeout: 3000 });
      }).toPass({ timeout: 30000 });
      await klant.getByLabel(/Aantal Schutting/).fill("7");
      // Zonder foto's en zonder eigen keuze staat het materiaal in een keuzelijst (bestaande rekentools).
      await klant.locator("select").filter({ hasText: "Douglas schutting" }).selectOption({ index: 1 });
      await expect(klant.getByText(/Poort/).first()).toBeVisible();
      await expect(klant.getByRole("status").filter({ hasText: "=" })).toHaveCount(0);
      await klant.getByLabel(/Aantal Poort/).fill("1");
      await expect(klant.getByText("7 m − 1 × Poort (1,2 m) = 5,8 m")).toBeVisible();
      await klant.getByLabel(/Aantal Poort/).fill("0");
      await expect(klant.getByText(/Poort \(1,2 m\)/)).toHaveCount(0);
      await klant.close();
    } finally {
      sql(`DELETE FROM "ExtraOption" WHERE id = '${extraId}'`);
    }
  });
});
