import { test, expect, seed, eigenA } from "./fixtures";

// Een onderdeel met twee verplichte materiaalcategorieën (Planken en Palen): beide tellen mee in de prijs.
// 10 m: Douglas (€ 40) + houten palen (€ 15) = € 550 materiaal; hardhout (€ 60) + betonpalen (€ 25) = € 850.
test("beide materiaalcategorieën tellen mee in de prijs van de klant", async ({ page }, info) => {
  const t = seed()[eigenA(info.project.name)].tweeCategorieen;
  await page.goto(`/t/${t.bedrijfSlug}/${t.toolSlug}`);
  await page.getByLabel("Aantal Schutting met palen").click();
  await page.keyboard.type("10");
  await page.getByRole("button", { name: /Douglas planken/ }).click();
  await page.locator("select").first().selectOption({ label: "Houten palen — € 15,00 / meter" }).catch(async () => {
    const opties = await page.locator("select option").allInnerTexts();
    await page.locator("select").first().selectOption({ index: opties.findIndex((o) => o.includes("Houten palen")) });
  });
  await expect(page.getByText(/Materiaalkosten\s*€\s*550,00/)).toBeVisible();
  await page.getByRole("button", { name: /Hardhouten planken/ }).click();
  const opties = await page.locator("select option").allInnerTexts();
  await page.locator("select").first().selectOption({ index: opties.findIndex((o) => o.includes("Betonpalen")) });
  await expect(page.getByText(/Materiaalkosten\s*€\s*850,00/)).toBeVisible();
});
