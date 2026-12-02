import { test, expect } from "./fixtures";
import { VRAGEN } from "../app/lib/landing/feiten";

// Landingspagina (homepage): volgorde van de secties, ankers, hero, prijzen, vragen, Google-uitleg, thema's en beweging.
const BREEDTES = [320, 360, 390, 430, 768, 1024, 1280, 1920];

test("volgorde van de secties; ankers uit de navigatie en oude ankerlinks bestaan", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Laat klanten zelf hun prijs berekenen");
  const koppen = await page.locator("main h2").allTextContents();
  expect(koppen).toEqual([
    "Meer tijd voor je vak",
    "In vier stappen staat je rekentool online",
    "Zo gemaakt, helemaal van jou",
    "Hij rekent op jouw site. Ook als jij niet werkt.",
    "Wat Kostenplan kost",
    "Vragen van hoveniers",
    "Bouw je rekentool vanavond nog.",
    "Hoe gebruiken we jouw Google-gegevens?",
  ]);
  for (const id of ["zo-werkt-het", "editor", "aanvragen", "prijzen", "vragen", "huisstijl", "onderdelen"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
});

test("elke knop voor aanmelden heet 'Maak rekentool' en leidt naar /probeer", async ({ page }) => {
  await page.goto("/");
  const knoppen = page.getByRole("link", { name: /^Maak rekentool/ });
  expect(await knoppen.count()).toBeGreaterThanOrEqual(3);
  for (const href of await knoppen.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) expect(href).toBe("/probeer");
  await expect(page.getByRole("link", { name: /Probeer gratis/ })).toHaveCount(0);
});

test("hero-beeld: computerscherm en telefoon met één beschrijving voor schermlezers", async ({ page }) => {
  await page.goto("/");
  const beeld = page.getByRole("img", { name: /website van een hovenier met de rekentool erop, op een computerscherm en op een telefoon/ });
  await expect(beeld).toHaveCount(1);
  expect(await beeld.getAttribute("aria-label")).toMatch(/€\s?\d/);
});

test("editor-sectie: beide screenshots laden", async ({ page }) => {
  await page.goto("/");
  const sectie = page.locator("#editor");
  await sectie.scrollIntoViewIfNeeded();
  const geladen = await sectie.locator("img").evaluateAll((imgs) => (imgs as HTMLImageElement[]).map((i) => i.complete && i.naturalWidth > 0));
  expect(geladen.length).toBe(2);
  await page.waitForTimeout(500);
  expect(await sectie.locator("img").evaluateAll((imgs) => (imgs as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
});

for (const b of BREEDTES) {
  test(`${b} px: niets loopt horizontaal uit en de knoppen blijven op één regel`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "viewport wordt hier zelf gezet");
    await page.setViewportSize({ width: b, height: 900 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const hoog = await page.locator("header .v2-btn").evaluate((e) => e.getBoundingClientRect().height);
    expect(hoog).toBeLessThan(60);
  });
}

test("prijzen: bij 'Per jaar' staat de besparing, berekend uit de prijzen", async ({ page }) => {
  await page.goto("/");
  const sectie = page.locator("#prijzen");
  await expect(sectie.getByText(/Bespaar/)).toHaveCount(0);
  await sectie.getByRole("button", { name: "Per jaar" }).click();
  await expect(sectie.getByText(/Bespaar\s€\s49 per jaar \(14%\)/)).toBeVisible();
  await expect(sectie.getByText(/Bespaar\s€\s129 per jaar \(16%\)/)).toBeVisible();
  await expect(sectie.getByRole("button", { name: "Per jaar" })).toHaveAttribute("aria-pressed", "true");
});

test("vragen: dicht, antwoorden in de DOM, toetsenbord en JSON-LD kloppen", async ({ page }) => {
  await page.goto("/");
  const sectie = page.locator("#vragen");
  const rijen = sectie.locator("details");
  await expect(rijen).toHaveCount(VRAGEN.length);
  for (const v of VRAGEN) expect(await sectie.textContent()).toContain(v.antwoord.slice(0, 40));
  const eerste = rijen.first();
  await expect(eerste).not.toHaveAttribute("open", "");
  const samenvatting = eerste.locator("summary");
  expect((await samenvatting.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await samenvatting.focus();
  await page.keyboard.press("Enter");
  await expect(eerste).toHaveAttribute("open", "");
  await expect(sectie.getByText(VRAGEN[0]!.antwoord)).toBeVisible();
  await page.keyboard.press("Space");
  await expect(eerste).not.toHaveAttribute("open", "");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  const faq = ld["@graph"].find((x: { "@type": string }) => x["@type"] === "FAQPage");
  expect(faq.mainEntity.map((q: { name: string }) => q.name)).toEqual(VRAGEN.map((v) => v.vraag));
  expect(ld["@graph"].map((x: { "@type": string }) => x["@type"])).toEqual(expect.arrayContaining(["Organization", "WebSite", "SoftwareApplication", "FAQPage"]));
});

test("Google-uitleg staat in de HTML (zonder JavaScript leesbaar) met link naar het privacybeleid", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("Hoe gebruiken we jouw Google-gegevens?");
  expect(html).toContain("Inloggen met Google");
  expect(html).toMatch(/href="\/privacybeleid"/);
});

test("metadata: indexeerbaar, canonical, OpenGraph en geen verouderd label", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(/^https?:\/\/[^/]+\/?$/);
  expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toContain("/api/og/landing");
  await expect(page).toHaveTitle("Prijscalculator voor hoveniers | Kostenplan");
});

test("navigatiebalk: boven de content, ankerlinks landen eronder", async ({ page }, info) => {
  await page.goto("/");
  const header = page.locator("header").first();
  const stijl = await header.evaluate((e) => ({ pos: getComputedStyle(e).position, z: Number(getComputedStyle(e).zIndex), breedte: e.getBoundingClientRect().width, venster: window.innerWidth }));
  expect(stijl.pos).toBe("sticky");
  expect(stijl.z).toBeGreaterThanOrEqual(40);
  expect(stijl.breedte).toBe(stijl.venster);
  if (info.project.name === "desktop") {
    const hoogte = (await header.boundingBox())!.height;
    for (const [naam, kop] of [["Prijzen", "#h-prijzen"], ["Vragen", "#h-vragen"], ["Zo werkt het", "#h-zo"]] as const) {
      await page.locator("header nav").getByRole("link", { name: naam, exact: true }).click();
      await page.waitForTimeout(1000);
      expect((await page.locator(kop).boundingBox())!.y).toBeGreaterThanOrEqual(hoogte - 1);
    }
  }
});

test("donker thema volgt de systeeminstelling; het product in de hero blijft licht", async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3200/");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector(".v2")!).backgroundColor)).toBe("rgb(10, 16, 13)");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector(".mk-win")!).backgroundColor)).toBe("rgb(255, 255, 255)");
  await ctx.close();
});

test("reduced motion: alles staat direct zichtbaar en er loopt geen animatie", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3200/");
  const r = await page.evaluate(() => ({
    lopend: document.getAnimations().filter((a) => a.playState === "running").length,
    onzichtbaar: [...document.querySelectorAll(".v2-in, .mk-win, .mk-phone, .v2-onthul, main h2")].filter((e) => Number(getComputedStyle(e).opacity) < 1).length,
  }));
  expect(r.lopend).toBe(0);
  expect(r.onzichtbaar).toBe(0);
  await ctx.close();
});

test("scroll-onthulling vervaagt geen tekst: kaarten en koppen zijn bij het laden altijd volledig dekkend", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(1500);
  const doorzichtig = await page.evaluate(() => [...document.querySelectorAll("main .v2-onthul, main h2")].filter((e) => Number(getComputedStyle(e).opacity) < 1).length);
  expect(doorzichtig).toBe(0);
});

test("afsluiter: groot websiteveld, knop eronder en 'zonder website' als tekstlink onder de knop", async ({ page }, info) => {
  await page.goto("/");
  const sectie = page.locator('section[aria-labelledby="h-afsluiter"]');
  await sectie.scrollIntoViewIfNeeded();
  const veld = sectie.getByLabel("Jouw website");
  const knop = sectie.getByRole("button", { name: "Haal mijn logo en kleuren op" });
  const link = sectie.getByRole("link", { name: /^Maak rekentool zonder website in te vullen/ });
  const [v, k, l] = await Promise.all([veld.boundingBox(), knop.boundingBox(), link.boundingBox()]);
  // Volgorde onder elkaar: veld, knop, link.
  expect(v!.y + v!.height).toBeLessThanOrEqual(k!.y + 1);
  expect(k!.y + k!.height).toBeLessThanOrEqual(l!.y + 1);
  // Het veld is breed genoeg voor een webadres en even breed als de knop; hoog genoeg om comfortabel te tikken.
  expect(v!.width).toBeGreaterThanOrEqual(info.project.name === "desktop" ? 380 : 280);
  expect(Math.abs(v!.width - k!.width)).toBeLessThan(2);
  expect(v!.height).toBeGreaterThanOrEqual(52);
  // De link is een tekstlink: geen knopvorm.
  expect(await link.evaluate((e) => !e.classList.contains("v2-btn") && getComputedStyle(e).textDecorationLine.includes("underline"))).toBe(true);
  expect(await link.getAttribute("href")).toBe("/probeer");
  // Een ongeldig adres geeft een melding; een geldig adres gaat mee naar /probeer.
  await veld.fill("geen website");
  await knop.click();
  await expect(sectie.getByRole("alert")).toContainText("Dat lijkt geen website");
  await veld.fill("jouwtuinbedrijf.nl");
  await knop.click();
  await page.waitForURL(/\/probeer\?site=/);
  expect(decodeURIComponent(new URL(page.url()).searchParams.get("site") ?? "")).toContain("jouwtuinbedrijf.nl");
});

test.describe("themaknop in de header", () => {
  const bg = (page: import("@playwright/test").Page) => page.evaluate(() => getComputedStyle(document.querySelector(".v2")!).backgroundColor);

  test("wisselt tussen licht en donker, onthoudt de keuze en geldt op andere pagina's", async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3200/");
    expect(await bg(page)).toBe("rgb(245, 247, 245)");
    const knop = page.getByRole("button", { name: "Schakel naar donkere weergave" });
    await expect(knop).toBeVisible();
    await knop.click();
    expect(await bg(page)).toBe("rgb(10, 16, 13)");
    await expect(page.getByRole("button", { name: "Schakel naar lichte weergave" })).toBeVisible();
    // Blijft na verversen en op een andere pagina (ook zonder header, zoals inloggen).
    await page.reload();
    expect(await bg(page)).toBe("rgb(10, 16, 13)");
    await page.goto("http://localhost:3200/prijzen");
    expect(await bg(page)).toBe("rgb(10, 16, 13)");
    await page.goto("http://localhost:3200/login");
    expect(await bg(page)).toBe("rgb(10, 16, 13)");
    // Terug naar licht.
    await page.goto("http://localhost:3200/");
    await page.getByRole("button", { name: "Schakel naar lichte weergave" }).click();
    expect(await bg(page)).toBe("rgb(245, 247, 245)");
    await ctx.close();
  });

  test("zonder keuze volgt de pagina het apparaat; een keuze wint van het apparaat", async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3200/");
    expect(await bg(page)).toBe("rgb(10, 16, 13)");
    await page.getByRole("button", { name: "Schakel naar lichte weergave" }).click();
    expect(await bg(page)).toBe("rgb(245, 247, 245)");
    await page.reload();
    expect(await bg(page)).toBe("rgb(245, 247, 245)");
    await ctx.close();
  });

  test("past in de header op een smalle telefoon en is met het toetsenbord te bedienen", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 700 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3200/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const knop = page.getByRole("button", { name: /Schakel naar/ });
    const b = (await knop.boundingBox())!;
    expect(b.width).toBeGreaterThanOrEqual(44);
    await knop.focus();
    await page.keyboard.press("Enter");
    expect(await bg(page)).toBe("rgb(10, 16, 13)");
    await ctx.close();
  });
});
