// Schermafbeeldingen van de rekentool-weergave (gast-editor, Uitproberen) voor de shadcn-proef.
//   node scripts/ui-pilot/screenshots.mjs <map>      (dev-server op http://localhost:3300)
import { chromium } from "playwright-core";
import fs from "node:fs";
const map = process.argv[2] ?? "screenshots/before";
fs.mkdirSync(map, { recursive: true });
const BASE = process.env.BASE ?? "http://localhost:3300";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

async function maak(naam, viewport) {
  const ctx = await b.newContext({ viewport, reducedMotion: "reduce", locale: "nl-NL", timezoneId: "Europe/Amsterdam" });
  const p = await ctx.newPage();
  await p.addInitScript(() => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.addEventListener("DOMContentLoaded", () => document.head.append(st)); });
  await p.goto(`${BASE}/probeer`, { waitUntil: "load" });
  const mobiel = viewport.width < 768;
  // Vier onderdelen kiezen, zodat de tegelweergave (kaarten) verschijnt.
  if (mobiel) await p.getByRole("button", { name: "Overslaan" }).click();
  for (const n of ["Graszoden", "Kunstgras"]) await p.getByText(n, { exact: true }).first().click();
  if (mobiel) {
    const balk = p.locator("[data-actiebalk]");
    await balk.getByRole("button", { name: "Volgende" }).click();
    await balk.getByRole("button", { name: "Maak mijn rekentool" }).click();
  } else {
    await p.getByRole("button", { name: /Maak mijn rekentool/ }).first().click();
  }
  await p.waitForURL(/\/probeer\/editor/, { timeout: 30000 });
  const f = p.frameLocator("iframe").first();
  await f.getByRole("button", { name: /Bestrating/ }).first().waitFor({ timeout: 30000 });
  await p.waitForTimeout(1500);
  const alles = async (suffix) => {
    await p.screenshot({ path: `${map}/${naam}-${suffix}-pagina.png`, fullPage: false });
    await f.locator("body").screenshot({ path: `${map}/${naam}-${suffix}-rekentool.png` });
  };
  await alles("1-begin");
  await f.getByRole("button", { name: /Bestrating/ }).first().click();
  await p.waitForTimeout(800);
  const veld = f.getByRole("spinbutton").first().or(f.locator("input[inputmode='decimal']").first());
  await veld.fill("20").catch(() => {});
  await p.waitForTimeout(800);
  await alles("2-onderdeel-open");
  await ctx.close();
}
await maak("desktop", { width: 1440, height: 900 });
await maak("mobiel", { width: 390, height: 844 });
await b.close();
console.log("klaar:", fs.readdirSync(map).join(", "));
