import { execFileSync } from "node:child_process";
import { test, expect, seed } from "./fixtures";

// Review, vraag aan de hovenier, op Klaar zetten en alles wat een voorbeeld (gratis account) niet mag: afgedwongen in de database.
const psql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", q]).toString().trim();
const sql = psql;
// Een poging die moet mislukken: geeft de foutmelding van de database.
const fout = (q: string): string => {
  try {
    psql(q);
    return "";
  } catch (e) {
    return String((e as { stderr?: Buffer }).stderr ?? e);
  }
};
const bypass = (q: string) => psql(`BEGIN; SET LOCAL kostenplan.preview_schrijven='on'; ${q}; COMMIT;`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { cookie, GEBRUIKERS } = require("../scripts/test/ids.js");

test.describe.configure({ mode: "serial" });
test.beforeEach(({}, info) => test.skip(info.project.name === "mobiel", "desktop"));

const CSV = "Onderdeel;Eenheid;Prijs\nSchutting douglas;m2;85,50\nSchutting beton;m2;110\nPoort;m2;\n";
const csv = (tekst: string) => ({ name: "prijslijst.csv", mimeType: "text/csv", buffer: Buffer.from(tekst) });

test("van aanvraag tot voorbeeld: review, vraag, op Klaar zetten, beperkingen, verval en upgrade", async ({ browser }) => {
  test.setTimeout(240_000);
  const C = seed().d.company1;
  const opruimen = () => {
    const tools = sql(`SELECT id FROM "Tool" WHERE "companyId"='${C}'`).split("\n").filter(Boolean);
    for (const t of tools) bypass(`DELETE FROM "Tool" WHERE id='${t}'`);
    sql(`DELETE FROM "ImportJob" WHERE "companyId"='${C}'`);
    sql(`DELETE FROM "AdminAuditLog" WHERE "companyId"='${C}'`);
    sql(`UPDATE "Company" SET "overrideTier"=NULL WHERE id='${C}'`);
    sql(`DELETE FROM "AdminInstelling"`);
  };
  opruimen();
  const hovenier = await browser.newContext({ baseURL: "http://localhost:3200" });
  await hovenier.addCookies([cookie(GEBRUIKERS.d, "http://localhost:3200")]);
  const beheer = await browser.newContext({ baseURL: "http://localhost:3200" });
  await beheer.addCookies([cookie(GEBRUIKERS.admin, "http://localhost:3200")]);
  const h = await hovenier.newPage();
  const a = await beheer.newPage();
  try {
    // 1. De hovenier stuurt zijn prijslijst in; er ontstaat een concept (vaste vervanger voor het taalmodel).
    await h.goto("/dashboard/inrichten");
    await h.locator("#inr-bestand").setInputFiles(csv(CSV));
    await h.locator("#inr-kvk").fill("12345678");
    await h.getByRole("button", { name: "Prijslijst versturen" }).click();
    await expect(h).toHaveURL(/\/dashboard\/inrichten$/);
    await expect.poll(() => sql(`SELECT status FROM "ImportJob" WHERE "companyId"='${C}'`), { timeout: 30000 }).toBe("CONCEPT");
    const job = sql(`SELECT id FROM "ImportJob" WHERE "companyId"='${C}'`);
    // Nog geen rekentool voor de hovenier: het concept staat alleen in de beheertabellen.
    expect(sql(`SELECT count(*) FROM "Tool" WHERE "companyId"='${C}'`)).toBe("0");

    // 2. Beheer opent de review: bronrij naast elk materiaal, een ontbrekende prijs is gemarkeerd, Klaar zetten kan nog niet.
    await a.goto(`/admin/klanten/${C}`);
    await a.getByRole("link", { name: "Open review" }).click();
    await expect(a.getByRole("heading", { name: "Review inrichting" })).toBeVisible();
    const poort = a.locator('[data-materiaal]').filter({ has: a.getByLabel("Prijs Schutting beton") });
    await expect(poort).toContainText("R3: Schutting beton | m2 | 110");
    await expect(a.getByText("prijs ontbreekt").first()).toBeVisible();
    const klaarKnop = a.getByRole("button", { name: /^Op Klaar zetten/ });
    await expect(klaarKnop).toBeDisabled();
    expect(sql(`SELECT status FROM "ImportJob" WHERE id='${job}'`)).toBe("IN_REVIEW");

    // 3. Een vraag aan de hovenier: de aanvraag blijft In behandeling, de hovenier ziet de vraag en antwoordt.
    await a.locator("#r-vraagtekst").fill("Wat is de prijs van de poort?");
    await a.getByRole("button", { name: "Vraag versturen" }).click();
    await expect(a.getByText("De vraag is verstuurd naar de hovenier.")).toBeVisible();
    await h.goto("/dashboard/inrichten");
    await expect(h.getByText("Wat is de prijs van de poort?")).toBeVisible();
    await expect(h.getByRole("listitem").filter({ hasText: "In behandeling" })).toHaveAttribute("aria-current", "step");
    await h.getByLabel("Je antwoord").fill("150 euro");
    await h.getByRole("button", { name: "Antwoord versturen" }).click();
    await expect(h.getByText("Jouw antwoord: 150 euro")).toBeVisible({ timeout: 30000 });
    // Op Klaar zetten kan niet zolang een vraag openstaat (nu beantwoord), de prijs mist nog.
    await a.reload();
    await expect(a.getByText("Antwoord: 150 euro")).toBeVisible();

    // 4. Prijs invullen, goedkeuren, opslaan, op Klaar zetten.
    await a.getByLabel("Prijs Poort").fill("150");
    await expect(a.getByRole("button", { name: /^Op Klaar zetten/ })).toBeDisabled(); // nog niet goedgekeurd
    await a.getByLabel("Goedgekeurd").check();
    await expect(a.getByRole("button", { name: /^Op Klaar zetten/ })).toBeEnabled();
    await a.getByRole("button", { name: /^Op Klaar zetten/ }).click();
    await expect(a).toHaveURL(new RegExp(`/admin/klanten/${C}`), { timeout: 20000 });
    expect(sql(`SELECT status FROM "ImportJob" WHERE id='${job}'`)).toBe("KLAAR");

    // De rekentool staat in het account als voorbeeld van 14 dagen; prijzen en tarieven uit het concept en de vragenlijst.
    const tool = sql(`SELECT id FROM "Tool" WHERE "companyId"='${C}'`);
    expect(sql(`SELECT round(extract(epoch from ("previewVerlooptOp" - now()))/86400) FROM "Tool" WHERE id='${tool}'`)).toBe("14");
    expect(sql(`SELECT status FROM "Tool" WHERE id='${tool}'`)).toBe("CONCEPT");
    expect(sql(`SELECT string_agg(mo.prijs::text, ',' ORDER BY mo.naam) FROM "MaterialOption" mo JOIN "MaterialCategory" mc ON mc.id = mo."materialCategoryId" JOIN "Product" p ON p.id = mc."productId" WHERE p."toolId"='${tool}'`)).toBe("150,110,85.5");
    expect(sql(`SELECT "arbeidTariefUur" || ':' || "voorrijTarief" || ':' || "btwPercentage" FROM "CostSettings" WHERE "toolId"='${tool}'`)).toBe("55:35:21");
    // Reviewtijd is vastgelegd en het auditlog kent de oplevering.
    expect(Number(sql(`SELECT count(*) FROM "ReviewSessie" WHERE "importJobId"='${job}' AND "eindOp" >= "startOp"`))).toBeGreaterThanOrEqual(1);
    expect(sql(`SELECT count(*) FROM "AdminAuditLog" WHERE "companyId"='${C}' AND actie='op-klaar-gezet'`)).toBe("1");

    // 5. De hovenier ziet: Klaar, en een voorbeeld met aftelling. Geen knoppen om te wijzigen, live te zetten of in te sluiten.
    await h.goto("/dashboard/inrichten");
    await expect(h.getByRole("listitem").filter({ hasText: "Klaar" })).toHaveAttribute("aria-current", "step");
    await h.goto("/dashboard/tools");
    await expect(h.getByText("Voorbeeld · nog 14 dagen").filter({ visible: true }).first()).toBeVisible();
    await h.goto(`/dashboard/tools/${tool}`);
    await expect(h.locator("[data-preview-scherm]")).toBeVisible();
    await expect(h.getByRole("link", { name: "Upgrade naar Pro" })).toBeVisible();
    await expect(h.getByRole("button", { name: /Zet op mijn website|Bewerken/ })).toHaveCount(0);
    await expect(h.locator('iframe[title^="Voorbeeld van"]')).toBeVisible();
    for (const pad of [`/dashboard/tools/${tool}?paneel=website`, `/dashboard/tools/${tool}?sectie=prijzen`, `/dashboard/tools/${tool}/publiceren`, `/dashboard/tools/${tool}/bouwer`, `/dashboard/tools/${tool}/uiterlijk`]) {
      await h.goto(pad);
      await expect(h.locator("[data-preview-scherm]"), pad).toBeVisible();
    }
    // Uitproberen werkt in het voorbeeld (testmodus).
    const frame = h.frameLocator('iframe[title^="Voorbeeld van"]');
    await expect(frame.locator("body")).toContainText(/Testmodus|Stel je project samen/i, { timeout: 20000 });
    // Niet publiek: niet via de link en niet via de insluiting.
    const slug = sql(`SELECT slug FROM "Tool" WHERE id='${tool}'`);
    const t = await h.request.get(`/t/dijkstra-d/${slug}`);
    expect(await t.text()).not.toContain("Schutting douglas");
    const e = await h.request.get(`/embed/${tool}`);
    expect(await e.text()).not.toContain("Schutting douglas");

    // 6. Afgedwongen in de database, ook bij een directe aanroep: niets wijzigen, niets toevoegen, niet live zetten.
    expect(fout(`UPDATE "Product" SET naam='Anders' WHERE "toolId"='${tool}'`)).toContain("voorbeeld");
    expect(fout(`INSERT INTO "Product" (id, "toolId", naam, "updatedAt") VALUES ('nieuwprod1', '${tool}', 'Nieuw', now())`)).toContain("voorbeeld");
    expect(fout(`DELETE FROM "Product" WHERE "toolId"='${tool}'`)).toContain("voorbeeld");
    expect(fout(`UPDATE "MaterialOption" SET prijs=1 WHERE "materialCategoryId" IN (SELECT mc.id FROM "MaterialCategory" mc JOIN "Product" p ON p.id=mc."productId" WHERE p."toolId"='${tool}')`)).toContain("voorbeeld");
    expect(fout(`UPDATE "CostSettings" SET "arbeidTariefUur"=1 WHERE "toolId"='${tool}'`)).toContain("voorbeeld");
    expect(fout(`UPDATE "Branding" SET "primaireKleur"='#000000' WHERE "toolId"='${tool}'`)).toContain("voorbeeld");
    expect(fout(`UPDATE "Tool" SET status='GEPUBLICEERD' WHERE id='${tool}'`)).toContain("live");
    expect(fout(`UPDATE "Tool" SET naam='Anders' WHERE id='${tool}'`)).toContain("voorbeeld");
    expect(fout(`UPDATE "Tool" SET "embedConfig"='{"radiusPx": 1}'::jsonb WHERE id='${tool}'`)).toContain("voorbeeld");
    expect(fout(`UPDATE "Tool" SET "previewVerlooptOp"=NULL WHERE id='${tool}'`)).toContain("voorbeeld");
    // Alles is onveranderd gebleven.
    expect(sql(`SELECT p.naam FROM "Product" p WHERE p."toolId"='${tool}'`)).toBe("Testonderdeel");
    expect(sql(`SELECT status FROM "Tool" WHERE id='${tool}'`)).toBe("CONCEPT");
    // Een voorbeeld telt niet mee voor de limieten van het account.
    expect(sql(`SELECT count(*) FROM "Tool" WHERE "companyId"='${C}' AND "previewVerlooptOp" IS NULL`)).toBe("0");

    // 7. Na 14 dagen: vergrendeld, ook de rechtstreekse voorbeeldlink.
    bypass(`UPDATE "Tool" SET "previewVerlooptOp"=now() - interval '1 day' WHERE id='${tool}'`);
    await h.goto("/dashboard/tools");
    await expect(h.getByText("Voorbeeld · verlopen").filter({ visible: true }).first()).toBeVisible();
    await h.goto(`/dashboard/tools/${tool}`);
    await expect(h.getByText("Dit voorbeeld is verlopen.")).toBeVisible();
    await expect(h.locator('iframe[title^="Voorbeeld van"]')).toHaveCount(0);
    expect((await h.request.get(`/voorbeeld/${tool}`)).status()).toBe(404);

    // 8. Upgrade naar Pro: alles is meteen vrijgegeven, zonder opnieuw te importeren.
    sql(`UPDATE "Company" SET "overrideTier"='PRO' WHERE id='${C}'`);
    await h.goto(`/dashboard/tools/${tool}`);
    await expect(h.locator("[data-preview-scherm]")).toHaveCount(0);
    await expect(h.getByRole("button", { name: "Bewerken", exact: true })).toBeVisible({ timeout: 20000 });
    expect(sql(`SELECT "previewVerlooptOp" IS NULL FROM "Tool" WHERE id='${tool}'`)).toBe("t");
    // Bewerken (ook direct in de database) kan nu, en live zetten ook.
    expect(fout(`UPDATE "Product" SET naam='Aangepast' WHERE "toolId"='${tool}'`)).toBe("");
    expect(fout(`UPDATE "Tool" SET status='GEPUBLICEERD' WHERE id='${tool}'`)).toBe("");
  } finally {
    await hovenier.close();
    await beheer.close();
    opruimen();
  }
});

test("een Pro-account krijgt de rekentool meteen volledig vrijgegeven (geen voorbeeld)", async ({ browser }) => {
  test.setTimeout(180_000);
  const A = seed().a2.company1;
  const opruimen = () => {
    for (const t of sql(`SELECT id FROM "Tool" WHERE "companyId"='${A}' AND "importSleutel" LIKE 'inrichting-%'`).split("\n").filter(Boolean)) sql(`DELETE FROM "Tool" WHERE id='${t}'`);
    sql(`DELETE FROM "ImportJob" WHERE "companyId"='${A}'`);
    sql(`DELETE FROM "AdminAuditLog" WHERE "companyId"='${A}'`);
  };
  opruimen();
  const hovenier = await browser.newContext({ baseURL: "http://localhost:3200" });
  await hovenier.addCookies([cookie(GEBRUIKERS.a2, "http://localhost:3200")]);
  const beheer = await browser.newContext({ baseURL: "http://localhost:3200" });
  await beheer.addCookies([cookie(GEBRUIKERS.admin, "http://localhost:3200")]);
  const h = await hovenier.newPage();
  const a = await beheer.newPage();
  try {
    await h.goto("/dashboard/inrichten");
    await h.locator("#inr-bestand").setInputFiles(csv("Onderdeel;Eenheid;Prijs\nHaag beuk;m1;12,50\n"));
    await h.getByRole("button", { name: "Prijslijst versturen" }).click();
    await expect.poll(() => sql(`SELECT status FROM "ImportJob" WHERE "companyId"='${A}'`), { timeout: 30000 }).toBe("CONCEPT");
    await a.goto(`/admin/klanten/${A}`);
    await a.getByRole("link", { name: "Open review" }).click();
    await a.getByLabel("Goedgekeurd").check();
    await a.getByRole("button", { name: /Op Klaar zetten \(volledig vrijgegeven\)/ }).click();
    await expect(a).toHaveURL(new RegExp(`/admin/klanten/${A}`), { timeout: 20000 });
    const tool = sql(`SELECT id FROM "Tool" WHERE "companyId"='${A}' AND "importSleutel" LIKE 'inrichting-%'`);
    expect(sql(`SELECT "previewVerlooptOp" IS NULL FROM "Tool" WHERE id='${tool}'`)).toBe("t");
    await h.goto(`/dashboard/tools/${tool}`);
    await expect(h.locator("[data-preview-scherm]")).toHaveCount(0);
    await expect(h.getByRole("button", { name: "Bewerken", exact: true })).toBeVisible({ timeout: 20000 });
  } finally {
    await hovenier.close();
    await beheer.close();
    opruimen();
  }
});
