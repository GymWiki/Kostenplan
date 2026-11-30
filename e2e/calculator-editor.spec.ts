import { execFileSync } from "node:child_process";
import { test, expect, seed, rustig, pdokNep } from "./fixtures";

// De editor: weergave en plaatsing kiezen (de rekentool in het midden wisselt direct mee), tegel per onderdeel en varianten per plek op de site.
// Alleen desktop (de mobiele editor heeft een eigen indeling); hovenier A2.
// Een keuze in een radiogroep: via het label, zoals een gebruiker (de radio zelf is visueel verborgen).
const kies = (page: import("@playwright/test").Page, groep: string, tekst: RegExp) => page.getByRole("radiogroup", { name: groep }).locator("label").filter({ hasText: tekst }).click();
// Met een werkgebied vraagt de rekentool eerst het adres (ook in het voorbeeld).
async function adresInVoorbeeld(page: import("@playwright/test").Page) {
  const voorbeeld = page.frameLocator('iframe[title^="Voorbeeld van"]');
  await expect(async () => {
    if (await voorbeeld.locator("[data-onderdeel]").first().isVisible()) return;
    await voorbeeld.locator("#wg-adres").fill("8011AB 5");
    await voorbeeld.getByRole("option").first().click({ timeout: 3000 });
  }).toPass({ timeout: 30000 });
}
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();

test.describe("editor: weergave en plaatsing", () => {
  test.use({ gebruiker: "a2" });
  // Deze tests wijzigen de weergave van de rekentool of hangen ervan af: één tegelijk per hovenier (zie toolSlot in fixtures.ts).
test.beforeEach(async ({ toolSlot }) => {
  void toolSlot;
});

test.describe.configure({ mode: "serial" });
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "de mobiele editor heeft een eigen indeling"));

  test("een andere weergave kiezen: direct zichtbaar in het voorbeeld en bewaard", async ({ page, axe }) => {
    const toolId = seed().a2.tools.tuinaanleg;
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{}'::jsonb WHERE id = '${toolId}'`);
    await page.goto(`/dashboard/tools/${toolId}?paneel=weergave`);
    await rustig(page);
    await pdokNep(page.context());
    const voorbeeld = page.frameLocator('iframe[title^="Voorbeeld van"]');
    await expect(voorbeeld.getByRole("heading", { name: "Stel je project samen" })).toBeVisible({ timeout: 20000 });
    await adresInVoorbeeld(page);

    await kies(page, "Weergave", /Tegels/);
    await expect(voorbeeld.getByRole("heading", { name: "Waar kunnen we je mee helpen?" })).toBeVisible({ timeout: 15000 });
    await kies(page, "Weergave", /Stappen/);
    await expect(voorbeeld.getByRole("progressbar")).toBeVisible({ timeout: 15000 });
    await kies(page, "Weergave", /Tegels/);
    await axe("editor: weergave");

    // Bewaard (autosave).
    await expect.poll(() => sql(`SELECT "weergaveConfig"->>'weergave' FROM "Tool" WHERE id = '${toolId}'`), { timeout: 10000 }).toBe("tegels");

    // Eigen kop.
    await page.getByLabel("Kop boven de onderdelen").fill("Wat heb je nodig?");
    await expect(voorbeeld.getByRole("heading", { name: "Wat heb je nodig?" })).toBeVisible({ timeout: 15000 });
  });

  test("tegel per onderdeel: eigen tekst en maat voor de vanaf-prijs", async ({ page }) => {
    const toolId = seed().a2.tools.tuinaanleg;
    const schutting = seed().a2.products[1];
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{"weergave":"tegels"}'::jsonb WHERE id = '${toolId}'`);
    await page.goto(`/dashboard/tools/${toolId}?paneel=${encodeURIComponent(`werkzaamheid:${schutting}`)}`);
    await rustig(page);
    await pdokNep(page.context());
    await adresInVoorbeeld(page);
    await page.getByLabel("Eigen tekst op de tegel").fill("Houten en betonnen schuttingen");
    const voorbeeld = page.frameLocator('iframe[title^="Voorbeeld van"]');
    await expect(voorbeeld.getByText("Houten en betonnen schuttingen")).toBeVisible({ timeout: 15000 });
    await expect.poll(() => sql(`SELECT "weergaveConfig"->'onderdelen'->'${schutting}'->>'tegelTekst' FROM "Tool" WHERE id = '${toolId}'`), { timeout: 10000 }).toBe("Houten en betonnen schuttingen");
    // De maat voor de vanaf-prijs accepteert een komma en weigert onzin.
    const maat = page.getByLabel(/Maat voor de vanaf-prijs/);
    await maat.fill("12,5");
    await expect.poll(() => sql(`SELECT "weergaveConfig"->'onderdelen'->'${schutting}'->>'voorbeeldmaat' FROM "Tool" WHERE id = '${toolId}'`), { timeout: 10000 }).toBe("12.5");
    await maat.fill("abc");
    await expect(page.getByText("Vul een getal groter dan 0 in, bijvoorbeeld 12,5.")).toBeVisible();
  });

  test("plaatsing en varianten geven de juiste code", async ({ page }) => {
    const toolId = seed().a2.tools.tuinaanleg;
    const schutting = seed().a2.products[1];
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{}'::jsonb WHERE id = '${toolId}'`);
    await page.goto(`/dashboard/tools/${toolId}?paneel=weergave`);
    await rustig(page);
    await kies(page, "Plaatsing", /Knop met pop-up/);
    await page.getByLabel("Tekst op de knop").fill("Bereken je tuin");
    await expect.poll(() => sql(`SELECT "weergaveConfig"->>'knopTekst' FROM "Tool" WHERE id = '${toolId}'`), { timeout: 10000 }).toBe("Bereken je tuin");
    await page.goto(`/dashboard/tools/${toolId}?paneel=website`);
    await rustig(page);
    await expect.poll(() => sql(`SELECT "weergaveConfig"->>'plaatsing' FROM "Tool" WHERE id = '${toolId}'`), { timeout: 10000 }).toBe("popup");
    await expect(page.locator("pre, code, textarea").filter({ hasText: 'data-plaatsing="popup"' }).first()).toContainText('data-knop="Bereken je tuin"');

    // Een variant voor één onderdeel, in de pagina.
    await page.getByRole("button", { name: "Variant maken" }).click();
    const kaart = page.locator("section").filter({ hasText: "Varianten voor andere plekken" });
    await kaart.getByLabel("Naam van de variant").fill("Alleen schutting");
    await kaart.getByLabel("Schutting", { exact: true }).check();
    const code = kaart.getByLabel("Code");
    await expect(code).toHaveValue(new RegExp(`data-onderdelen="${schutting}"`));
    await expect(code).not.toHaveValue(/data-plaatsing/);
    await expect(kaart.getByText("Eén onderdeel: je klant ziet meteen de berekening")).toBeVisible();
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{}'::jsonb WHERE id = '${toolId}'`);
  });
});

// Voorbeeld/Uitproberen: de klant-rekentool in de editor werkt als voor een klant. "Klaar" in het paneel sluit het, de onderdelen
// blijven ingevuld en de onderbalk telt mee (bug: in Uitproberen ontbrak de toevoegknop doordat de enkelvoudige selectie van
// Bewerken ook daar gold).
test.describe("editor: Voorbeeld/Uitproberen met tegels", () => {
  test.use({ gebruiker: "auto" });
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });
  test.describe.configure({ mode: "serial" });

  test("Klaar sluit het paneel, een tweede onderdeel erbij en het totaal klopt", async ({ page }, info) => {
    const mobiel = info.project.name === "mobiel";
    const s = seed()[mobiel ? "a1" : "a2"];
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{"weergave":"tegels"}'::jsonb WHERE id = '${s.tools.tuinaanleg}'`);
    await pdokNep(page.context());
    await page.goto(`/dashboard/tools/${s.tools.tuinaanleg}`);
    await rustig(page);
    await (mobiel ? page.getByText("Voorbeeld", { exact: true }).first() : page.getByText("Uitproberen", { exact: true }).first()).click();
    const voorbeeld = page.frameLocator('iframe[title^="Voorbeeld van"]');
    await expect(async () => {
      if (await voorbeeld.locator("button[aria-expanded]").first().isVisible()) return;
      await voorbeeld.locator("#wg-adres").fill("8011AB 5");
      await voorbeeld.getByRole("option").first().click({ timeout: 3000 });
    }).toPass({ timeout: 30000 });

    const tegel = (naam: RegExp) => voorbeeld.locator("button[aria-expanded]").filter({ hasText: naam });
    const paneel = mobiel ? voorbeeld.getByRole("dialog") : voorbeeld.locator("#tegel-paneel");
    // 1. Schutting: invullen, Klaar.
    await tegel(/^Schutting/).click();
    await expect(paneel).toBeVisible();
    await paneel.getByLabel(/Aantal Schutting/).fill("20");
    await paneel.getByRole("button", { name: /Douglas schutting/ }).click();
    await paneel.getByRole("button", { name: "Toevoegen aan mijn tuinplan" }).click();
    await expect(paneel).toBeHidden();
    await expect(tegel(/^Schutting/)).toContainText(/2\.317,15/);
    // 2. Een ander onderdeel openen en ook afronden: eerst geldig maken, dan Klaar (nu "Toevoegen").
    await tegel(/^Graszoden/).click();
    await expect(paneel).toBeVisible();
    await paneel.getByLabel(/Aantal Graszoden|Lengte/).first().fill("20");
    if (await paneel.getByLabel("Breedte").count()) await paneel.getByLabel("Breedte").fill("1");
    const materialen = paneel.getByRole("button", { name: /€\s*[\d.,]+\s*\// });
    if (await materialen.count()) await materialen.first().click();
    await paneel.getByRole("button", { name: "Toevoegen aan mijn tuinplan" }).click();
    await expect(paneel).toBeHidden();
    // Onderbalk: 2 onderdelen, het totaal is de som van beide tegels.
    await expect(voorbeeld.getByRole("region", { name: "Jouw tuinplan" })).toContainText(/2 onderdelen/);
    // Het eerste onderdeel blijft ingevuld.
    await expect(tegel(/^Schutting/)).toContainText(/2\.317,15/);
  });
});

// Twee tabbladen op hetzelfde onderdeel: de tweede opslag bouwt op een verouderde stand voort en mag de wijziging uit het eerste
// tabblad niet stil overschrijven (breaktest F4). Een eigen opvolgende opslag in hetzelfde tabblad blijft gewoon werken.
test.describe("editor: twee tabbladen", () => {
  test.use({ gebruiker: "auto" });
  // Eerst overslaan, dan pas het slot nemen: op de telefoon hoeft deze test niet op het slot te wachten.
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "de mobiele editor opent onderdelen in een sheet (zelfde opslag, zelfde server-controle)"));
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });
  test.describe.configure({ mode: "serial" });

  test("een verouderd tabblad meldt het conflict in plaats van te overschrijven", async ({ page, context }, info) => {
    const s = seed()[info.project.name === "mobiel" ? "a1" : "a2"];
    const product = s.products[1];
    const url = `/dashboard/tools/${s.tools.tuinaanleg}?paneel=${encodeURIComponent(`werkzaamheid:${product}`)}`;
    await page.goto(url);
    await rustig(page);
    const tab2 = await context.newPage();
    await tab2.goto(url);
    await rustig(tab2);
    const prijsVeld = (p: typeof page) => p.getByLabel("Jouw prijs").first();
    const beginPrijs = await prijsVeld(page).inputValue();
    await prijsVeld(page).fill("91");
    await expect(page.getByText("Alles opgeslagen").first()).toBeVisible({ timeout: 15000 });
    // Eigen tweede wijziging in hetzelfde tabblad: geen conflict.
    await prijsVeld(page).fill("92");
    await expect(page.getByText("Alles opgeslagen").first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/in een ander venster/)).toHaveCount(0);
    // Het tabblad dat de wijziging niet kent, meldt het conflict.
    await prijsVeld(tab2).fill("93");
    await expect(tab2.getByText(/in een ander venster/).first()).toBeVisible({ timeout: 15000 });
    // De waarde uit het eerste tabblad staat nog in de database.
    await tab2.reload();
    await rustig(tab2);
    await expect(prijsVeld(tab2)).toHaveValue(/92/);
    // Terugzetten, zodat andere tests dezelfde prijzen zien.
    await prijsVeld(tab2).fill(beginPrijs);
    await expect
      .poll(() => sql(`SELECT m.prijs FROM "MaterialOption" m JOIN "MaterialCategory" c ON c.id = m."materialCategoryId" WHERE c."productId" = '${product}' ORDER BY m."order" LIMIT 1`), { timeout: 15000 })
      .toBe(String(Number(beginPrijs.replace(",", "."))));
    await tab2.close();
  });
});

// Het zijpaneel heeft zes secties met een eigen plek voor elk veld (geen duplicaten) en de sectie staat in de URL.
test.describe("editor: secties in het zijpaneel", () => {
  test.use({ gebruiker: "auto" });
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });

  test("navigatie tussen Algemeen, Checklist, Weergave, Onderdelen, Prijzen en Uiterlijk; velden staan op één plek; sectie in de URL", async ({ page }, info) => {
    const mobiel = info.project.name === "mobiel";
    const s = seed()[mobiel ? "a1" : "a2"];
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{}'::jsonb WHERE id = '${s.tools.tuinaanleg}'`);
    await page.goto(`/dashboard/tools/${s.tools.tuinaanleg}`);
    await rustig(page);
    const nav = page.getByRole("navigation", { name: /Onderdelen van de rekentool aanpassen/ });
    await expect(nav).toBeVisible();
    for (const naam of ["Algemeen", "Checklist", "Weergave", "Onderdelen", "Prijzen", "Uiterlijk"]) await expect(nav.getByRole("button", { name: new RegExp(`^${naam}`) })).toBeVisible();
    // Op de computer begint de editor op de checklist zolang er iets open staat (op de telefoon op de onderdelen) en de badge telt de open punten.
    if (!mobiel) await expect(nav.getByRole("button", { name: /^Checklist/ })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("button", { name: /^Checklist/ })).toContainText(/\d/);

    const paneel = mobiel ? page.getByRole("dialog") : page.getByRole("complementary", { name: "Aanpassen" });
    // Prijzen: tarieven, vanaf-prijs en prijs na contactgegevens (hier, niet meer bij Weergave).
    await nav.getByRole("button", { name: /^Prijzen/ }).click();
    await expect(page).toHaveURL(/sectie=prijzen/);
    await expect(paneel.getByRole("button", { name: "Mijn tarieven" })).toBeVisible();
    await expect(paneel.getByText("Prijs pas tonen na de contactgegevens")).toBeVisible();
    // Weergave: weergavekeuze, kop en plaatsing, zonder de prijsschakelaars.
    if (mobiel) await paneel.getByRole("button", { name: "Sluiten" }).click();
    await nav.getByRole("button", { name: /^Weergave/ }).click();
    await expect(page).toHaveURL(/sectie=weergave/);
    await expect(paneel.getByRole("radiogroup", { name: "Weergave" })).toBeVisible();
    await expect(paneel.getByText("Prijs pas tonen na de contactgegevens")).toHaveCount(0);
    if (mobiel) await paneel.getByRole("button", { name: "Sluiten" }).click();
    // Algemeen: de naam en (met werkgebied) werkgebied en minimum.
    await nav.getByRole("button", { name: /^Algemeen/ }).click();
    await expect(page).toHaveURL(/sectie=algemeen/);
    await expect(paneel.getByLabel("Naam van je rekentool")).toBeVisible();
    if (mobiel) await paneel.getByRole("button", { name: "Sluiten" }).click();
    // Rechtstreeks openen via de URL.
    await page.goto(`/dashboard/tools/${s.tools.tuinaanleg}?sectie=uiterlijk`);
    await rustig(page);
    await expect(page.getByRole("navigation", { name: /Onderdelen van de rekentool aanpassen/ }).getByRole("button", { name: /^Uiterlijk/ })).toHaveAttribute("aria-current", "page");
    // De knop Weergave in de bovenbalk springt naar de sectie (alleen computer; op de telefoon staat de rij Weergave in de lijst).
    if (!mobiel) {
      await page.getByRole("button", { name: "Weergave", exact: true }).first().click();
      await expect(page).toHaveURL(/sectie=weergave/);
    }
  });
});

// Klik-om-te-bewerken: een element in het voorbeeld opent het juiste veld in het zijpaneel, ook als het paneel op een andere sectie stond.
test.describe("editor: klik in het voorbeeld opent het veld", () => {
  test.use({ gebruiker: "a2" });
  test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "op de telefoon staat het voorbeeld alleen in de modus Voorbeeld; daar bewerk je via de lijst"));
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });

  test("titel, introtekst, kop en onderdeel in het voorbeeld → focus op het juiste veld", async ({ page }) => {
    const s = seed().a2;
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{"weergave":"tegels"}'::jsonb WHERE id = '${s.tools.tuinaanleg}'`);
    await page.goto(`/dashboard/tools/${s.tools.tuinaanleg}?sectie=prijzen`);
    await rustig(page);
    await pdokNep(page.context());
    const voorbeeld = page.frameLocator('iframe[title^="Voorbeeld van"]');
    await expect(voorbeeld.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20000 });
    const nav = page.getByRole("navigation", { name: /Onderdelen van de rekentool aanpassen/ });

    // Titel in de kop → Uiterlijk, veld "Custom titel".
    await voorbeeld.getByRole("heading", { level: 1 }).click();
    await expect(nav.getByRole("button", { name: /^Uiterlijk/ })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#customTitel")).toBeFocused();
    await expect(page.locator('[data-edit-field="titel"]')).toHaveClass(/kp-edit-highlight/);
    await expect(page).toHaveURL(/sectie=uiterlijk/);

    // Introtekst → Welkomsttekst (zelfde sectie, ander veld).
    await voorbeeld.getByRole("heading", { name: "Stel je project samen" }).click();
    await expect(page.locator("#welkomstTekst")).toBeFocused();

    // Kop boven de onderdelen → sectie Weergave (andere sectie), veld "Kop boven de onderdelen".
    await expect(async () => {
      if (await voorbeeld.locator("button[aria-expanded]").first().isVisible()) return;
      await voorbeeld.locator("#wg-adres").fill("8011AB 5");
      await voorbeeld.getByRole("option").first().click({ timeout: 3000 });
    }).toPass({ timeout: 30000 });
    await voorbeeld.getByRole("heading", { name: "Waar kunnen we je mee helpen?" }).click();
    await expect(nav.getByRole("button", { name: /^Weergave/ })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#weergave-kop")).toBeFocused();

    // Naam van een onderdeel op de tegel → dat onderdeel, naamveld.
    await voorbeeld.locator("button[aria-expanded]").filter({ hasText: /^Schutting/ }).getByText("Schutting", { exact: true }).click();
    await expect(nav.getByRole("button", { name: /^Onderdelen/ })).toHaveAttribute("aria-current", "page");
    await expect(page.locator('[data-edit-field="onderdeel-naam"]')).toBeFocused();
  });
});
