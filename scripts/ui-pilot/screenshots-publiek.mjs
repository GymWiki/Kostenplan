// Schermafbeeldingen van de publieke klant-rekentool en de embed (testomgeving met testdata).
//   BASE=http://localhost:3200 node scripts/ui-pilot/screenshots-publiek.mjs <map>
import { chromium } from "playwright-core";
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { antwoord, TEGEL } = require("../mobile-ux/fake-pdok.js");
const seed = JSON.parse(fs.readFileSync("test-results/seed.json", "utf8")).a1;
const map = process.argv[2] ?? "screenshots/after-v2";
const BASE = process.env.BASE ?? "http://localhost:3200";
fs.mkdirSync(map, { recursive: true });
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

async function pagina(naam, viewport, pad, kader) {
  const ctx = await b.newContext({ viewport, reducedMotion: "reduce", locale: "nl-NL", timezoneId: "Europe/Amsterdam" });
  await ctx.route("https://api.pdok.nl/**", (route) => {
    const r = antwoord(route.request().url());
    return route.fulfill({ status: r.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(r.body) });
  });
  await ctx.route("https://service.pdok.nl/**", (route) => route.fulfill({ status: 200, contentType: "image/png", body: TEGEL }));
  const p = await ctx.newPage();
  await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}"; document.head.append(s); }));
  await p.goto(`${BASE}${pad}`, { waitUntil: "load" });
  const f = kader ? p.frameLocator("iframe").first() : p;
  await f.locator("#wg-adres").waitFor({ timeout: 30000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${map}/${naam}-1-begin.png` });
  await f.locator("#wg-adres").fill("8011AB 5");
  await f.getByRole("option").first().click({ timeout: 8000 });
  await p.waitForTimeout(1000);
  await f.getByLabel(/Aantal Schutting/).fill("20");
  await f.locator("select").first().selectOption({ index: 1 }).catch(() => {});
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${map}/${naam}-2-ingevuld.png` });
  await p.screenshot({ path: `${map}/${naam}-3-hele-pagina.png`, fullPage: true });
  await ctx.close();
}
const desktop = { width: 1440, height: 900 }, mobiel = { width: 390, height: 844 };
for (const [n, v] of [["desktop", desktop], ["mobiel", mobiel]]) {
  await pagina(`publiek-${n}`, v, `/t/${seed.bedrijfSlug}/${seed.tuinaanlegSlug}`, false);
  await pagina(`embed-${n}`, v, `/test-embed?tool=${seed.tools.tuinaanleg}&modus=iframe`, true);
}
await b.close();
console.log("klaar:", fs.readdirSync(map).filter((x) => /publiek|embed/.test(x)).join(", "));
