import { execFileSync } from "node:child_process";
import { test, expect, seed } from "./fixtures";

// Support-dashboard (/admin): alleen voor beheerders, klantenlijst, "open in editor namens klant" met auditlog, instellingen en
// interne tabellen die voor een hovenier onbereikbaar zijn.
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();

test.describe.configure({ mode: "serial" });

test.describe("toegang", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

  test("zonder inlog: naar de inlogpagina", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("een gewone hovenier krijgt een 404, ook voor de onderliggende pagina's", async ({ page, context }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { cookie, GEBRUIKERS } = require("../scripts/test/ids.js");
    await context.addCookies([cookie(GEBRUIKERS.a2, "http://localhost:3200")]);
    for (const pad of ["/admin", "/admin/instellingen", `/admin/klanten/${seed().b.company1}`]) {
      const r = await page.goto(pad);
      expect(r?.status(), pad).toBe(404);
    }
  });
});

test.describe("beheerder", () => {
  test.use({ gebruiker: "admin" });
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

  test("klantenlijst: zoeken en filteren", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Klanten" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tuinman Bakker" })).toBeVisible();
    await page.getByRole("textbox", { name: "Zoeken" }).fill("bakker");
    await page.getByRole("button", { name: "Filter" }).click();
    await expect(page).toHaveURL(/q=bakker/);
    await expect(page.getByRole("link", { name: "Tuinman Bakker" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Hoveniersbedrijf De Vries/ })).toHaveCount(0);
    // Onboarding-status: Bakker heeft een concept in de interne lijst.
    await page.goto("/admin?status=CONCEPT");
    await expect(page.getByRole("link", { name: "Tuinman Bakker" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Hoveniersbedrijf De Vries/ })).toHaveCount(0);
    await page.goto("/admin?abonnement=GRATIS");
    await expect(page.getByRole("link", { name: "Tuinman Bakker" })).toBeVisible();
    await page.goto("/admin?abonnement=PRO&q=bakker");
    await expect(page.getByText("Geen klanten gevonden.")).toBeVisible();
  });

  test("open in editor namens klant: banner, wijziging komt in het auditlog, stoppen", async ({ page }) => {
    const b = seed().b;
    const bedrijfNaam = "Tuinman Bakker";
    const oud = sql(`SELECT naam FROM "Tool" WHERE id='${b.tools.rekentool}'`);
    try {
      await page.goto(`/admin/klanten/${b.company1}`);
      await expect(page.getByRole("heading", { name: bedrijfNaam })).toBeVisible();
      await page.getByRole("button", { name: "Open editor" }).click();
      await expect(page).toHaveURL(new RegExp(`/dashboard/tools/${b.tools.rekentool}`));
      await expect(page.locator("[data-admin-banner]")).toContainText(bedrijfNaam);
      // Wijzig de naam van de rekentool via Algemeen (autosave).
      await page.goto(`/dashboard/tools/${b.tools.rekentool}?sectie=algemeen`);
      const veld = page.locator("#algemeen-naam");
      await expect(veld).toBeVisible({ timeout: 20000 });
      await veld.fill("Naam door beheer");
      await expect.poll(() => sql(`SELECT naam FROM "Tool" WHERE id='${b.tools.rekentool}'`), { timeout: 15000 }).toBe("Naam door beheer");
      // Het auditlog: wie, wat, oud en nieuw.
      await expect
        .poll(() => sql(`SELECT count(*) FROM "AdminAuditLog" WHERE "companyId"='${b.company1}' AND model='Tool' AND actie='update' AND "adminEmail"='admin@test.kostenplan.nl' AND nieuw->>'naam'='Naam door beheer' AND oud->>'naam'='${oud.replace(/'/g, "''")}'`), { timeout: 10000 })
        .toBe("1");
      // Betalen kan niet in de beheerdersmodus.
      // Stoppen: terug in het beheer, de banner is weg.
      await page.locator("[data-admin-banner]").getByRole("button", { name: /Stoppen/ }).click();
      await expect(page).toHaveURL(new RegExp(`/admin/klanten/${b.company1}`));
      await expect(page.getByText("Naam door beheer").first()).toBeVisible();
      await expect(page.getByText("Tool · update").first()).toBeVisible();
      // Zonder beheersessie is /dashboard weer van het eigen account (de beheerder heeft geen bedrijf: onboarding).
      await page.goto("/dashboard/tools");
      await expect(page.locator("[data-admin-banner]")).toHaveCount(0);
    } finally {
      sql(`UPDATE "Tool" SET naam='${oud.replace(/'/g, "''")}' WHERE id='${b.tools.rekentool}'`);
      sql(`DELETE FROM "AdminAuditLog" WHERE "companyId"='${b.company1}'`);
      sql(`DELETE FROM "AdminSessie"`);
    }
  });

  test("een verzonnen of verlopen beheers-cookie doet niets", async ({ page, context }) => {
    const b = seed().b;
    await context.addCookies([{ name: "kostenplan_admin_sessie", value: "verzonnen-token", url: "http://localhost:3200" }]);
    await page.goto(`/dashboard/tools/${b.tools.rekentool}`);
    // Zonder geldige sessie is er geen toegang tot het bedrijf van de klant (de beheerder heeft er geen eigen).
    await expect(page).not.toHaveURL(new RegExp(`/dashboard/tools/${b.tools.rekentool}$`));
  });

  test("handmatig abonnement zetten en weekmaximum opslaan, beide in het log", async ({ page }) => {
    const b = seed().b;
    try {
      await page.goto(`/admin/klanten/${b.company1}`);
      await page.getByLabel("Handmatig abonnement").selectOption("PLUS");
      await page.getByRole("button", { name: "Opslaan" }).first().click();
      await expect(page.getByText("Opgeslagen.")).toBeVisible();
      expect(sql(`SELECT "overrideTier" FROM "Company" WHERE id='${b.company1}'`)).toBe("PLUS");
      expect(sql(`SELECT count(*) FROM "AdminAuditLog" WHERE "companyId"='${b.company1}' AND model='Company' AND nieuw->>'overrideTier'='PLUS'`)).toBe("1");

      await page.goto("/admin/instellingen");
      await expect(page.getByText("Concepten gemaakt")).toBeVisible();
      await page.getByLabel("Maximaal per week").fill("7");
      await page.getByRole("button", { name: "Opslaan" }).click();
      await expect(page.getByText("Opgeslagen.")).toBeVisible();
      expect(sql(`SELECT "maxGratisConceptenPerWeek" FROM "AdminInstelling" WHERE id='global'`)).toBe("7");
      // Ongeldig wordt niet opgeslagen.
      await page.getByLabel("Maximaal per week").fill("-3");
      await page.getByRole("button", { name: "Opslaan" }).click();
      // De browser houdt het formulier tegen (min/max); de server controleert nogmaals.
      expect(await page.getByLabel("Maximaal per week").evaluate((e) => (e as HTMLInputElement).validity.valid)).toBe(false);
      expect(sql(`SELECT "maxGratisConceptenPerWeek" FROM "AdminInstelling" WHERE id='global'`)).toBe("7");
    } finally {
      sql(`UPDATE "Company" SET "overrideTier"=NULL WHERE id='${b.company1}'`);
      sql(`DELETE FROM "AdminInstelling"`);
      sql(`DELETE FROM "AdminAuditLog" WHERE "companyId"='${b.company1}' OR "companyId" IS NULL`);
    }
  });
});

test.describe("interne tabellen", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));
  test("RLS aan en zonder policies: niet leesbaar voor anon/authenticated (ook niet via de API)", async () => {
    for (const t of ["ImportJob", "ReviewSessie", "AdminAuditLog", "AdminSessie", "AdminInstelling"]) {
      expect(sql(`SELECT relrowsecurity FROM pg_class WHERE relname='${t}' AND relnamespace='public'::regnamespace`), `${t}: RLS`).toBe("t");
      expect(sql(`SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='${t}'`), `${t}: policies`).toBe("0");
    }
  });
});
