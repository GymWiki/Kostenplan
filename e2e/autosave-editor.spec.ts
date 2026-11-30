import { execFileSync } from "node:child_process";
import { test, expect, seed, rustig, eigenA } from "./fixtures";

// Autosave in de rekentool-editor: elk veld slaat vanzelf op (tekst gedebounced en bij verlaten, schakelaars direct), er is
// geen knop "Wijzigingen opslaan", ongeldige invoer wordt niet bewaard, niets gaat verloren bij snel wisselen, en na een
// verbindingsfout wordt vanzelf opnieuw geprobeerd.
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();

test.describe.configure({ mode: "serial" });
test.use({ gebruiker: "auto" });
test.beforeEach(async ({ toolSlot }) => {
  void toolSlot;
});

const terug = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "Terug", exact: true });
const geenOpslaanKnop = async (page: import("@playwright/test").Page) =>
  expect(page.getByRole("button", { name: /^(Naam opslaan|Branding opslaan|Instellingen opslaan|Wijzigingen opslaan)$/ })).toHaveCount(0);

test("Algemeen: naam wordt vanzelf bewaard; een lege naam niet", async ({ page }, info) => {
  const s = seed()[eigenA(info.project.name)];
  const t = s.tools.tuinaanleg;
  const oud = sql(`SELECT naam FROM "Tool" WHERE id='${t}'`);
  try {
    await page.goto(`/dashboard/tools/${t}?sectie=algemeen`);
    await rustig(page);
    await geenOpslaanKnop(page);
    const veld = page.locator("#algemeen-naam");
    await veld.fill("Autosave naam");
    await expect.poll(() => sql(`SELECT naam FROM "Tool" WHERE id='${t}'`), { timeout: 10000 }).toBe("Autosave naam");
    await page.reload();
    await rustig(page);
    await expect(page.locator("#algemeen-naam")).toHaveValue("Autosave naam");
    // Leeg: melding bij het veld, de laatste geldige naam blijft in de database.
    await page.locator("#algemeen-naam").fill("");
    await expect(page.getByText(/Vul een naam in/)).toBeVisible();
    await page.waitForTimeout(1500);
    expect(sql(`SELECT naam FROM "Tool" WHERE id='${t}'`)).toBe("Autosave naam");
  } finally {
    sql(`UPDATE "Tool" SET naam='${oud.replace(/'/g, "''")}' WHERE id='${t}'`);
  }
});

test("Uiterlijk: tekst, schakelaar en keuzelijst bewaard; snel typen en meteen terug verliest niets; ongeldig wordt niet bewaard", async ({ page }, info) => {
  const s = seed()[eigenA(info.project.name)];
  const t = s.tools.tuinaanleg;
  const kol = (k: string) => sql(`SELECT coalesce("${k}"::text,'') FROM "Branding" WHERE "toolId"='${t}'`);
  const oud = { titel: kol("customTitel"), bedankt: kol("bedankTekst"), positie: kol("contactPositie"), email: kol("toonEmail") };
  try {
    await page.goto(`/dashboard/tools/${t}?sectie=uiterlijk`);
    await rustig(page);
    await geenOpslaanKnop(page);
    // Snel typen en meteen terug naar het menu: de wijziging wordt alsnog bewaard.
    await page.locator("#customTitel").fill("Snelle titel");
    await terug(page).click();
    await expect.poll(() => kol("customTitel"), { timeout: 15000 }).toBe("Snelle titel");
    // Keuzelijst wordt direct bewaard.
    await page.goto(`/dashboard/tools/${t}?sectie=uiterlijk`);
    await rustig(page);
    await page.locator("#contactPositie").selectOption("ONDERAAN");
    await expect.poll(() => kol("contactPositie"), { timeout: 5000 }).toBe("ONDERAAN");
    // Schakelaar: twee keer snel klikken, de laatste stand wint (weer aan het begin).
    const schakelaar = page.getByRole("switch", { name: "E-mailadres tonen" }).or(page.getByLabel("E-mailadres tonen"));
    await schakelaar.first().click();
    await schakelaar.first().click();
    await expect.poll(() => kol("toonEmail"), { timeout: 8000 }).toBe(oud.email);
    // Ongeldig: een lege bedankttekst wordt niet bewaard; melding bij het veld.
    await page.locator("#bedankTekst").fill("");
    await expect(page.locator("#bedankTekst").locator("xpath=..").getByRole("alert")).toBeVisible({ timeout: 10000 });
    expect(kol("bedankTekst")).toBe(oud.bedankt);
    // Refresh: geldige wijziging blijft.
    await page.reload();
    await rustig(page);
    await expect(page.locator("#customTitel")).toHaveValue("Snelle titel");
  } finally {
    sql(`UPDATE "Branding" SET "customTitel"=${oud.titel ? `'${oud.titel.replace(/'/g, "''")}'` : "NULL"}, "bedankTekst"='${oud.bedankt.replace(/'/g, "''")}', "contactPositie"='${oud.positie}', "toonEmail"='${oud.email}' WHERE "toolId"='${t}'`);
  }
});

test("Prijzen: tarieven bewaard; een negatief bedrag niet", async ({ page }, info) => {
  const s = seed()[eigenA(info.project.name)];
  const t = s.tools.tuinaanleg;
  const voorrij = () => sql(`SELECT "voorrijTarief" FROM "CostSettings" WHERE "toolId"='${t}'`);
  const oud = voorrij();
  // Het opslaan van tarieven past ook de bedrijfsstandaard aan; die zetten we na afloop terug.
  const oudBedrijf = sql(`SELECT coalesce("standaardVoorrijTarief"::text,'') FROM "Company" WHERE id=(SELECT "companyId" FROM "Tool" WHERE id='${t}')`);
  try {
    await page.goto(`/dashboard/tools/${t}?sectie=prijzen`);
    await rustig(page);
    await page.getByRole("button", { name: "Mijn tarieven" }).click();
    const veld = page.locator("#tarief-voorrij");
    await expect(veld).toBeVisible();
    await expect(page.getByRole("button", { name: /^Opslaan$/ })).toHaveCount(0);
    const nieuw = (await veld.inputValue()) === "41" ? "43" : "41";
    await veld.fill(nieuw);
    await expect.poll(() => Number(voorrij()), { timeout: 10000 }).toBe(Number(nieuw));
    await veld.fill("-5");
    await expect(page.getByText(/Vul een bedrag in/).first()).toBeVisible();
    await page.waitForTimeout(1500);
    expect(Number(voorrij())).toBe(Number(nieuw));
  } finally {
    sql(`UPDATE "CostSettings" SET "voorrijTarief"=${oud} WHERE "toolId"='${t}'`);
    sql(`UPDATE "Company" SET "standaardVoorrijTarief"=${oudBedrijf || "NULL"} WHERE id=(SELECT "companyId" FROM "Tool" WHERE id='${t}')`);
  }
});

test("Resultaat: schakelaar direct bewaard, twee snelle klikken eindigen op de laatste stand", async ({ page }, info) => {
  const s = seed()[eigenA(info.project.name)];
  const t = s.tools.tuinaanleg;
  const kol = () => sql(`SELECT "arbeidZichtbaar" FROM "CostSettings" WHERE "toolId"='${t}'`);
  const oud = kol();
  try {
    await page.goto(`/dashboard/tools/${t}?paneel=resultaat`);
    await rustig(page);
    const sw = page.getByLabel("Arbeid tonen");
    await sw.click();
    await expect.poll(kol, { timeout: 6000 }).not.toBe(oud);
    await sw.click();
    await sw.click();
    await expect.poll(kol, { timeout: 6000 }).not.toBe(oud);
    await sw.click();
    await expect.poll(kol, { timeout: 6000 }).toBe(oud);
  } finally {
    sql(`UPDATE "CostSettings" SET "arbeidZichtbaar"='${oud}' WHERE "toolId"='${t}'`);
  }
});

test("offline tijdens het opslaan: de wijziging blijft staan en wordt bewaard zodra de verbinding terug is", async ({ page, context }, info) => {
  const s = seed()[eigenA(info.project.name)];
  const t = s.tools.tuinaanleg;
  const kol = () => sql(`SELECT coalesce("customTitel",'') FROM "Branding" WHERE "toolId"='${t}'`);
  const oud = kol();
  try {
    await page.goto(`/dashboard/tools/${t}?sectie=uiterlijk`);
    await rustig(page);
    await context.setOffline(true);
    await page.locator("#customTitel").fill("Offline titel");
    await expect(page.getByRole("alert").filter({ hasText: /Opslaan is niet gelukt/ })).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#customTitel")).toHaveValue("Offline titel");
    expect(kol()).toBe(oud);
    await context.setOffline(false);
    await expect.poll(kol, { timeout: 30000 }).toBe("Offline titel");
    await expect(page.getByText("Alles opgeslagen").first()).toBeVisible({ timeout: 15000 });
  } finally {
    await context.setOffline(false);
    sql(`UPDATE "Branding" SET "customTitel"=${oud ? `'${oud.replace(/'/g, "''")}'` : "NULL"} WHERE "toolId"='${t}'`);
  }
});

test("Zet op mijn website: embedinstellingen bewaard zonder knop", async ({ page }, info) => {
  const s = seed()[eigenA(info.project.name)];
  const t = s.tools.tuinaanleg;
  const hoogte = () => sql(`SELECT "embedConfig"->>'minimaleHoogtePx' FROM "Tool" WHERE id='${t}'`);
  const oud = sql(`SELECT coalesce("embedConfig"::text,'null') FROM "Tool" WHERE id='${t}'`);
  try {
    await page.goto(`/dashboard/tools/${t}?paneel=website`);
    await rustig(page);
    const veld = page.locator("#minimaleHoogtePx");
    test.skip(!(await veld.isVisible().catch(() => false)), "embedinstellingen niet beschikbaar in dit abonnement");
    await geenOpslaanKnop(page);
    await veld.fill("777");
    await expect.poll(hoogte, { timeout: 10000 }).toBe("777");
  } finally {
    sql(`UPDATE "Tool" SET "embedConfig"='${oud.replace(/'/g, "''")}'::jsonb WHERE id='${t}'`);
  }
});
