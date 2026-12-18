import { execFileSync } from "node:child_process";
import { test, expect, rustig } from "./fixtures";
import type { Page } from "@playwright/test";

// Zachte onboarding: na registreren direct naar het dashboard (geen verplichte stappen), met een lege staat, een "Aan de slag"-checklist en
// een overslaanbare rondleiding in de editor. Voortgang staat per gebruiker in de database.
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();

async function registreer(page: Page, projectNaam: string) {
  const email = `zacht-${projectNaam}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.kostenplan.nl`;
  await page.goto("/registreren");
  await rustig(page);
  await page.getByLabel(/e-?mail/i).first().fill(email);
  await page.getByLabel(/wachtwoord/i).first().fill("Testwachtwoord1!");
  const tweede = page.getByLabel(/herhaal|bevestig/i);
  if (await tweede.count()) await tweede.first().fill("Testwachtwoord1!");
  await page.getByRole("button", { name: /account aanmaken|registreren|aanmelden/i }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 30000 });
  return email;
}

const zichtbaar = (page: Page, naam: string | RegExp, rol: "heading" | "button" | "link" = "heading") => page.getByRole(rol, { name: naam }).filter({ visible: true }).first();

test.describe("nieuwe gebruiker", () => {
  test("registreren: direct het dashboard, geen verplichte stappen, drie keuzes en een checklist", async ({ page }, info) => {
    const email = await registreer(page, info.project.name);
    expect(page.url()).not.toMatch(/onboarding/);
    await expect(zichtbaar(page, "Welkom bij Kostenplan")).toBeVisible();
    for (const naam of [/Maak zelf je rekentool/, /Laat ons het voor je doen/, /Bekijk eerst een voorbeeld/]) {
      await expect(zichtbaar(page, naam, "link")).toBeVisible();
    }
    await expect(zichtbaar(page, "Aan de slag")).toBeVisible();
    await expect(page.getByText("0 van 5 stappen gedaan").filter({ visible: true }).first()).toBeVisible();
    // Het bedrijf is stilletjes aangemaakt met een neutrale naam; er is geen rekentool gemaakt.
    expect(sql(`SELECT count(*) FROM "Tool" t JOIN "Company" c ON c.id=t."companyId" WHERE c.naam='Mijn bedrijf' AND c."createdBy"=(SELECT id FROM "User" WHERE email='${email}')`)).toBe("0");
    // Oude onboarding-links gaan naar het dashboard.
    await page.goto("/onboarding/bedrijf");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("checklist: inklappen en verbergen blijven na verversen", async ({ page }, info) => {
    const email = await registreer(page, info.project.name);
    const knop = page.getByRole("button", { name: "Checklist inklappen" }).filter({ visible: true }).first();
    await knop.click();
    await expect(page.getByRole("button", { name: "Checklist uitklappen" }).filter({ visible: true }).first()).toBeVisible();
    await expect.poll(() => sql(`SELECT "checklistIngeklapt" FROM "OnboardingVoortgang" WHERE "userId"=(SELECT id FROM "User" WHERE email='${email}')`)).toBe("t");
    await page.reload();
    await expect(page.getByRole("button", { name: "Checklist uitklappen" }).filter({ visible: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Checklist verbergen" }).filter({ visible: true }).first().click();
    await expect(zichtbaar(page, "Aan de slag")).toBeHidden();
    await page.reload();
    await expect(zichtbaar(page, "Welkom bij Kostenplan")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Aan de slag" })).toHaveCount(0);
  });

  test("zelf een rekentool maken: checklist vinkt af, rondleiding start, is over te slaan en blijft weg", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "de rondleiding op een telefoon staat in de test hieronder");
    const email = await registreer(page, info.project.name);
    await zichtbaar(page, /Maak zelf je rekentool/, "link").click();
    await page.getByLabel("Hoe heet je rekentool?").fill("Mijn eerste tool");
    await page.getByRole("button", { name: "Maken en openen" }).click();
    await page.waitForURL(/\/dashboard\/tools\/[^/?]+/, { timeout: 30000 });

    // De rondleiding start vanzelf, één stap tegelijk, zonder iets te blokkeren.
    const rondleiding = page.getByRole("region", { name: "Rondleiding" });
    await expect(rondleiding).toBeVisible({ timeout: 20000 });
    await expect(rondleiding).toContainText("Stap 1 van 4");
    await expect(page.getByRole("button", { name: /Uitproberen/ }).first()).toBeEnabled();
    for (let i = 0; i < 4 && (await rondleiding.count()); i++) await rondleiding.getByRole("button", { name: /Volgende|Klaar/ }).click();
    await expect(rondleiding).toHaveCount(0);
    await expect.poll(() => sql(`SELECT rondleiding FROM "OnboardingVoortgang" WHERE "userId"=(SELECT id FROM "User" WHERE email='${email}')`)).toBe("afgerond");

    // Na verversen verschijnt hij niet opnieuw; via het menu is hij opnieuw te starten en over te slaan.
    await page.reload();
    await rustig(page);
    await expect(rondleiding).toHaveCount(0);
    await page.getByRole("button", { name: "Meer acties voor deze rekentool" }).click();
    await page.getByRole("menuitem", { name: "Rondleiding" }).click();
    await expect(rondleiding).toBeVisible();
    await rondleiding.getByRole("button", { name: "Overslaan" }).click();
    await expect(rondleiding).toHaveCount(0);

    // Uitproberen vinkt een stap van de checklist af (samen met "rekentool maken").
    await page.getByRole("button", { name: "Uitproberen" }).click();
    await expect.poll(() => sql(`SELECT count(*) FROM "OnboardingVoortgang" WHERE "uitgeprobeerdOp" IS NOT NULL AND "userId"=(SELECT id FROM "User" WHERE email='${email}')`)).toBe("1");
    await page.goto("/dashboard");
    await expect(page.getByText("2 van 5 stappen gedaan").filter({ visible: true }).first()).toBeVisible();
    // Zodra er een rekentool is, verdwijnen de drie startkeuzes.
    await expect(page.getByRole("heading", { name: "Welkom bij Kostenplan" })).toHaveCount(0);
  });

  test("op 375 px staat de rondleiding bovenin, binnen het scherm, en is over te slaan", async ({ page }, info) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await registreer(page, info.project.name);
    await page.goto("/dashboard/tools?nieuw=1");
    await page.getByLabel("Hoe heet je rekentool?").fill("Mobiele tool");
    await page.getByRole("button", { name: "Maken en openen" }).click();
    await page.waitForURL(/\/dashboard\/tools\/[^/?]+/, { timeout: 30000 });
    const rondleiding = page.getByRole("region", { name: "Rondleiding" });
    await expect(rondleiding).toBeVisible({ timeout: 20000 });
    const doos = (await rondleiding.boundingBox())!;
    expect(doos.x).toBeGreaterThanOrEqual(0);
    expect(doos.x + doos.width).toBeLessThanOrEqual(375);
    expect(doos.y).toBeLessThan(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await rondleiding.getByRole("button", { name: "Overslaan" }).click();
    await expect(rondleiding).toHaveCount(0);
    await page.reload();
    await rustig(page);
    await expect(rondleiding).toHaveCount(0);
  });
});

test.describe("bestaande gebruiker", () => {
  test.use({ gebruiker: "auto" });
  test("ziet geen checklist of startkeuzes en geen rondleiding, maar kan hem wel starten", async ({ page }, info) => {
    await page.goto("/dashboard");
    await rustig(page);
    await expect(page.getByRole("heading", { name: "Aan de slag" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Welkom bij Kostenplan" })).toHaveCount(0);
    test.skip(info.project.name === "mobiel", "de editor-menu's verschillen op mobiel");
    await page.goto("/dashboard/tools");
    await page.getByRole("link").filter({ hasText: /Tuinaanleg/ }).first().click();
    await page.waitForURL(/\/dashboard\/tools\/[^/?]+/);
    await rustig(page);
    await expect(page.getByRole("region", { name: "Rondleiding" })).toHaveCount(0);
    await page.getByRole("button", { name: "Meer acties voor deze rekentool" }).click();
    await page.getByRole("menuitem", { name: "Rondleiding" }).click();
    await expect(page.getByRole("region", { name: "Rondleiding" })).toBeVisible();
  });
});

test.describe("beheerder", () => {
  test.use({ gebruiker: "admin" });
  test("ziet de onboarding-funnel bij de cijfers", async ({ page }, info) => {
    test.skip(info.project.name === "mobiel", "desktop");
    await page.goto("/admin/instellingen");
    await expect(page.getByRole("heading", { name: "Onboarding-funnel" })).toBeVisible();
    await expect(page.getByText("Eerste onderdeel", { exact: true })).toBeVisible();
  });
});
