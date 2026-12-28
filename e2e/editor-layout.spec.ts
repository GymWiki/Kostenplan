import { test, expect, seed, rustig } from "./fixtures";

// Eén scrollmodel in de editor (desktop): de pagina zelf scrolt niet, de editor vult precies de hoogte onder de topbalk, en het
// zijpaneel scrolt apart. Browserzoom 80/100/125% is hetzelfde als een venster van 125%/100%/80% van de breedte en hoogte.
test.use({ gebruiker: "a2" });
test.beforeEach(async ({ toolSlot }) => {
  void toolSlot;
});

const meet = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const ed = document.querySelector("[data-editor-root]")!.getBoundingClientRect();
    const aside = document.querySelector("aside[aria-label=Aanpassen]") as HTMLElement | null;
    const nav = document.querySelector("aside.hidden")!.getBoundingClientRect();
    return {
      vh: window.innerHeight,
      doc: document.documentElement.scrollHeight,
      editorBodem: Math.round(ed.bottom),
      paneelScrolt: aside ? aside.scrollHeight > aside.clientHeight : null,
      navHoogte: Math.round(nav.height),
    };
  });

test("de editor vult de viewport; geen scroll van de pagina; zijpaneel scrolt apart; ook na resizen", async ({ page }, info) => {
  test.skip(info.project.name === "mobiel", "desktop-layout");
  const t = seed().a2.tools.tuinaanleg;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/dashboard/tools/${t}?sectie=uiterlijk`);
  await rustig(page);
  for (const [w, h] of [[1440, 900], [1152, 720], [1800, 1125], [1280, 560], [1440, 1300], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(150);
    const m = await meet(page);
    expect(m.doc, `${w}x${h}: geen scroll van de pagina`).toBeLessThanOrEqual(m.vh);
    expect(m.editorBodem, `${w}x${h}: editor tot onderaan`).toBe(m.vh);
    expect(m.navHoogte, `${w}x${h}: navigatie vaste hoogte`).toBe(m.vh);
    expect(m.paneelScrolt, `${w}x${h}: lang zijpaneel scrolt zelf`).toBe(true);
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => window.scrollY), `${w}x${h}: window blijft staan`).toBe(0);
  }
});

test("zelfde layout bij Uitproberen en met het telefoonframe in het voorbeeld", async ({ page }, info) => {
  test.skip(info.project.name === "mobiel", "desktop-layout");
  const t = seed().a2.tools.tuinaanleg;
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto(`/dashboard/tools/${t}`);
  await rustig(page);
  await page.getByRole("button", { name: "Telefoon" }).click();
  let m = await meet(page);
  expect(m.doc).toBeLessThanOrEqual(m.vh);
  expect(m.editorBodem).toBe(m.vh);
  await page.getByRole("button", { name: "Uitproberen", exact: true }).click();
  m = await meet(page);
  expect(m.doc).toBeLessThanOrEqual(m.vh);
  expect(m.editorBodem).toBe(m.vh);
  await page.mouse.wheel(0, 3000);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
