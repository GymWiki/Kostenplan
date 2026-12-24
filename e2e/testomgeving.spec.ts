import { execFileSync } from "node:child_process";
import { test, expect, seed } from "./fixtures";

// Testomgeving in het support-dashboard: alleen voor beheerders, banner, seed en reset, geen echte mail, niet in de cijfers,
// vlaggen die eerst alleen voor het testaccount aan staan, en isolatie van echte klantdata.
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();

test.describe.configure({ mode: "serial" });

test.describe("toegang", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

  test("zonder inlog: 401; een gewone hovenier: 403 en geen pagina", async ({ page, context, request }) => {
    const zonder = await request.post("/api/admin/testomgeving", { form: { actie: "start", sleutel: "pro" } });
    expect(zonder.status()).toBe(401);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { cookie, GEBRUIKERS } = require("../scripts/test/ids.js");
    await context.addCookies([cookie(GEBRUIKERS.a2, "http://localhost:3200")]);
    const r = await page.request.post("/api/admin/testomgeving", { form: { actie: "start", sleutel: "pro" } });
    expect(r.status()).toBe(403);
    const reset = await page.request.post("/api/admin/testomgeving", { form: { actie: "reset", sleutel: "pro" } });
    expect(reset.status()).toBe(403);
    expect((await page.goto("/admin/testomgeving"))?.status()).toBe(404);
    expect((await page.goto("/admin/functies"))?.status()).toBe(404);
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: "Testomgeving" })).toHaveCount(0);
    await expect(page.locator("[data-functie]")).toHaveCount(0);
  });
});

test.describe("beheerder", () => {
  test.use({ gebruiker: "admin" });
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

  test("Test Pro openen: banner, voorbeelddata, vlag zichtbaar, terugknop, auditlog", async ({ page }) => {
    await page.goto("/admin/testomgeving");
    await expect(page.getByRole("heading", { name: "Testomgeving" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Test Pro openen" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Test Gratis openen" })).toBeVisible();
    await page.getByRole("button", { name: "Test Pro openen" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    const banner = page.locator("[data-test-banner]");
    await expect(banner).toContainText("Testomgeving");
    await expect(banner).toContainText("wijzigingen raken geen echte klanten");
    await expect(page.locator("[data-admin-banner]")).toHaveCount(0);
    // andere kleur dan de beheerdersbanner (oranje)
    expect(await banner.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe("rgb(0, 0, 0)");
    await expect(page.locator("[data-functie='voorbeeld-nieuwe-functie']")).toBeVisible();
    // seed: rekentools en aanvragen
    expect(Number(sql(`SELECT count(*) FROM "Tool" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`))).toBeGreaterThanOrEqual(2);
    expect(Number(sql(`SELECT count(*) FROM "Lead" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`))).toBeGreaterThanOrEqual(4);
    expect(Number(sql(`SELECT count(*) FROM "OfferteV2" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`))).toBeGreaterThanOrEqual(2);
    await page.goto("/dashboard/leads");
    await expect(page.getByText("Test Klant Nieuw").locator("visible=true").first()).toBeVisible();
    // isolatie: niets van een echte hovenier
    await expect(page.getByText("Nina Nieuw")).toHaveCount(0);
    const a1 = seed().a1;
    expect((await page.goto(`/dashboard/leads/${a1.leads["nieuw"]}`))?.status()).toBe(404);
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Terug naar beheer" }).click();
    await expect(page).toHaveURL(/\/admin\/testomgeving/);
    expect(Number(sql(`SELECT count(*) FROM "AdminAuditLog" WHERE actie IN ('start-testomgeving','stop-testomgeving')`))).toBeGreaterThanOrEqual(2);
  });

  test("Test Gratis en Test nieuw account: andere situaties", async ({ page }) => {
    await page.goto("/admin/testomgeving");
    await page.getByRole("button", { name: "Test Gratis openen" }).click();
    await expect(page.locator("[data-test-banner]")).toContainText("Test Gratis");
    expect(sql(`SELECT "subscriptionTier" FROM "Company" WHERE "testSleutel"='gratis'`)).toBe("GRATIS");
    await page.goto("/admin/testomgeving");
    await page.getByRole("button", { name: "Test nieuw account openen" }).click();
    await expect(page.locator("[data-test-banner]")).toBeVisible();
    expect(sql(`SELECT count(*) FROM "Tool" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='leeg')`)).toBe("0");
  });

  test("reset herstelt de voorbeelddata, met bevestiging", async ({ page }) => {
    await page.goto("/admin/testomgeving");
    await page.getByRole("button", { name: "Test Pro openen" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    sql(`DELETE FROM "Lead" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`);
    expect(sql(`SELECT count(*) FROM "Lead" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`)).toBe("0");
    await page.goto("/admin/testomgeving");
    await page.getByRole("button", { name: "Testomgeving resetten" }).first().click();
    await page.getByRole("button", { name: "Annuleren" }).click();
    expect(sql(`SELECT count(*) FROM "Lead" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`)).toBe("0");
    await page.getByRole("button", { name: "Testomgeving resetten" }).first().click();
    await page.getByRole("button", { name: "Ja, reset" }).click();
    await expect(page.getByText("teruggezet naar de voorbeelddata")).toBeVisible();
    expect(Number(sql(`SELECT count(*) FROM "Lead" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro')`))).toBeGreaterThanOrEqual(4);
    expect(Number(sql(`SELECT count(*) FROM "AdminAuditLog" WHERE actie = 'reset-testomgeving'`))).toBeGreaterThanOrEqual(1);
  });

  test("testaccounts staan niet in klantenlijst en cijfers, tenzij je ze toont", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("link", { name: "Tuinman Bakker" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Test Pro" })).toHaveCount(0);
    await page.goto("/admin?test=1");
    await expect(page.getByRole("link", { name: "Test Pro" })).toBeVisible();
    await page.goto("/admin/instellingen");
    const gewoon = await page.locator("dl").first().innerText();
    expect(gewoon).not.toContain("Test Pro");
  });

  test("een testrekentool werkt, heeft een Test-badge en is niet indexeerbaar; mail gaat nergens heen", async ({ page, browser }) => {
    await page.goto("/admin/testomgeving");
    await page.getByRole("button", { name: "Test Pro openen" }).click();
    const slug = sql(`SELECT slug FROM "Tool" WHERE "companyId" = (SELECT id FROM "Company" WHERE "testSleutel"='pro') ORDER BY "order" LIMIT 1`);
    const publiek = await (await browser.newContext()).newPage();
    await publiek.goto(`/t/test-pro/${slug}`);
    await expect(publiek.locator("[data-test-badge]")).toBeVisible();
    await expect(publiek.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    // een aanvraag via de testrekentool: de mail wordt bewaard, niet verstuurd
    const bedrijfId = sql(`SELECT id FROM "Company" WHERE "testSleutel"='pro'`);
    const voor = Number(sql(`SELECT count(*) FROM "TestMail" WHERE "companyId" = '${bedrijfId}'`));
    await publiek.getByLabel(/Aantal Schutting/).fill("10");
    await publiek.getByRole("button", { name: /Douglas schutting/ }).click();
    await publiek.getByRole("button", { name: /Offerte aanvragen/ }).click();
    await publiek.locator("#lead-naam").fill("Test Klant Mail");
    await publiek.locator("#lead-email").fill("klant@example.com");
    await publiek.getByRole("button", { name: "Versturen" }).click();
    await expect(publiek.getByText(/Bedankt voor (je|uw) aanvraag/)).toBeVisible({ timeout: 20000 });
    await expect.poll(() => Number(sql(`SELECT count(*) FROM "TestMail" WHERE "companyId" = '${bedrijfId}'`)), { timeout: 30000 }).toBeGreaterThan(voor);
    expect(sql(`SELECT "mailVerzondOp" IS NOT NULL FROM "Lead" WHERE email = 'klant@example.com'`)).toBe("t");
    await page.goto("/admin/testomgeving");
    await expect(page.getByRole("heading", { name: "Verzonden testmails" })).toBeVisible();
    await expect(page.getByText("Nieuwe aanvraag").first()).toBeVisible();
    expect(Number(sql(`SELECT count(*) FROM "Company" WHERE "isTest" AND slug NOT LIKE 'test-%'`))).toBe(0);
  });

  test("functies: alleen testaccount, daarna iedereen, daarna weer terug", async ({ page, browser }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { cookie, GEBRUIKERS } = require("../scripts/test/ids.js");
    const hovenier = async () => {
      const ctx = await browser.newContext();
      await ctx.addCookies([cookie(GEBRUIKERS.a2, "http://localhost:3200")]);
      return ctx.newPage();
    };
    await page.goto("/admin/functies");
    await expect(page.getByText("voorbeeld-nieuwe-functie")).toBeVisible();
    const h1 = await hovenier();
    await h1.goto("/dashboard");
    await expect(h1.locator("[data-functie]")).toHaveCount(0);
    sql(`UPDATE "FeatureFlag" SET bereik = 'IEDEREEN' WHERE sleutel = 'voorbeeld-nieuwe-functie'`);
    try {
      await h1.goto("/dashboard");
      await expect(h1.locator("[data-functie]")).toBeVisible();
    } finally {
      sql(`UPDATE "FeatureFlag" SET bereik = 'TEST' WHERE sleutel = 'voorbeeld-nieuwe-functie'`);
    }
    // beheren via de pagina
    await page.getByRole("combobox", { name: "Zichtbaar voor" }).first().selectOption("UIT");
    await page.getByRole("button", { name: "Opslaan" }).first().click();
    await expect(page.getByText("Opgeslagen.")).toBeVisible();
    expect(sql(`SELECT bereik FROM "FeatureFlag" WHERE sleutel = 'voorbeeld-nieuwe-functie'`)).toBe("UIT");
    sql(`UPDATE "FeatureFlag" SET bereik = 'TEST' WHERE sleutel = 'voorbeeld-nieuwe-functie'`);
  });
});

// Beide schermformaten (desktop 1440 en mobiel 412): de beheerpagina en de banner passen zonder horizontaal scrollen.
test.describe("schermformaten", () => {
  test.use({ gebruiker: "admin" });
  test("beheerpagina, banner en terugknop passen op het scherm", async ({ page }) => {
    const geenOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await page.goto("/admin/testomgeving");
    expect(await geenOverflow()).toBe(true);
    await page.getByRole("button", { name: "Test Gratis openen" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator("[data-test-banner]")).toBeVisible();
    expect(await geenOverflow()).toBe(true);
    const knop = await page.getByRole("button", { name: "Terug naar beheer" }).boundingBox();
    expect(knop!.height).toBeGreaterThanOrEqual(44);
    await page.getByRole("button", { name: "Terug naar beheer" }).click();
    await expect(page).toHaveURL(/\/admin\/testomgeving/);
  });
});
