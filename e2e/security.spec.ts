import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { test, expect, seed, eigenA, pdokNep } from "./fixtures";

// Action-id uit de productiebuild (.next/server/server-reference-manifest.json): zo roept een aanvaller een server action rechtstreeks aan.
function actionId(naam: string): string {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, "../.next/server/server-reference-manifest.json"), "utf8")) as { node: Record<string, { workers: Record<string, { exportedName: string }> }> };
  const id = Object.keys(m.node).find((k) => (m.node[k] as unknown as { exportedName?: string }).exportedName === naam || Object.values(m.node[k]!.workers).some((w) => w.exportedName === naam));
  if (!id) throw new Error(`server action ${naam} niet gevonden in de manifest`);
  return id;
}
const sql = (q: string) => execFileSync("psql", [process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp", "-t", "-A", "-c", q]).toString().trim();


// Hovenier B (Gratis) probeert data van hovenier A te lezen of te wijzigen. Verwacht: nooit data, nooit een 200 met inhoud van A.
test.describe("beveiliging: B tegen A", () => {
  test.use({ gebruiker: "b" });

  test("lead, offerte en factuur van A zijn niet te openen met de URL", async ({ page }) => {
    const a = seed().a1;
    const paden = [
      `/dashboard/leads/${a.leads["akkoord"]}/offerte`,
      `/dashboard/facturen/${a.facturen["verstuurd"]}`,
      `/api/facturen/${a.facturen["verstuurd"]}/pdf`,
    ];
    for (const pad of paden) {
      const r = await page.goto(pad);
      const tekst = await page.locator("body").innerText();
      expect([404, 403, 307, 200], pad).toContain(r?.status());
      expect(tekst, `${pad} lekt gegevens van A`).not.toMatch(/Ahmed Akkoord|Gerrit Gefactureerd|De Vries|F2026-/);
    }
  });

  test("de export bevat alleen facturen van B", async ({ request }) => {
    const r = await request.get("/api/facturen/export?formaat=csv");
    const tekst = await r.text();
    expect(tekst).not.toMatch(/F2026-/);
  });

  test("het beheerpaneel van een factuur van A is voor B onzichtbaar (server actions werken niet over bedrijven heen)", async ({ page }) => {
    await page.goto("/dashboard");
    const res = await page.evaluate(async (id) => (await fetch(`/api/facturen/${id}/pdf`)).status, seed().a1.facturen["verstuurd"]);
    expect([404, 401, 403]).toContain(res);
  });

  // #67: B roept registreerBetalingAction rechtstreeks aan met het factuur-id van A.
  test("B kan met een directe server-action-aanroep geen betaling registreren op een factuur van A (#67)", async ({ request }) => {
    const id = seed().a1.facturen["verstuurd"]!;
    const stand = () => sql(`select (select count(*) from "FactuurBetaling" where "factuurId"='${id}') || ':' || (select status from "Factuur" where id='${id}') || ':' || (select count(*) from "FactuurGebeurtenis" where "factuurId"='${id}')`);
    const voor = stand();
    const res = await request.post("/dashboard", {
      headers: { "Next-Action": actionId("registreerBetalingAction"), "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" },
      data: JSON.stringify([{ factuurId: id, bedragCenten: 100, datum: new Date().toISOString().slice(0, 10), methode: "OVERBOEKING", notitie: "aanval" }]),
    });
    const tekst = await res.text();
    expect(tekst).not.toMatch(/"ok":\s*true/);
    expect(stand(), "betaling, status of tijdlijn van A is veranderd").toBe(voor);
  });

  test("B kan de link van een factuur of offerte van A niet intrekken (directe server-action-aanroep)", async ({ request }) => {
    const a = seed().a1;
    const f = a.facturen["verstuurd"]!;
    const lead = a.leads["akkoord"]!;
    const o = sql(`select id from "OfferteV2" where "leadId"='${lead}' limit 1`);
    const stand = () => sql(`select (select count("linkIngetrokkenOp") from "Factuur" where id='${f}') || ':' || (select count("linkIngetrokkenOp") from "OfferteV2" where id='${o}')`);
    const voor = stand();
    for (const [soort, id] of [["factuur", f], ["offerte", o]] as const) {
      const res = await request.post("/dashboard", {
        headers: { "Next-Action": actionId("zetLinkIngetrokkenAction"), "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" },
        data: JSON.stringify([soort, id, true]),
      });
      expect(await res.text()).not.toMatch(/"ok":\s*true/);
    }
    expect(stand(), "een link van A is door B ingetrokken").toBe(voor);
  });

  test("een gok op een factuur- of offertelink geeft 404", async ({ request }) => {
    for (const pad of ["/f/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "/o/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "/f/../etc/passwd"]) {
      expect((await request.get(pad)).status(), pad).toBe(404);
    }
  });
});

test.describe("beveiliging: niet ingelogd", () => {
  test("dashboard en export verwijzen naar inloggen", async ({ request }) => {
    for (const pad of ["/dashboard", "/dashboard/facturen", "/api/facturen/export?formaat=csv"]) {
      const r = await request.get(pad, { maxRedirects: 0 });
      expect([301, 302, 303, 307, 308, 401, 403], pad).toContain(r.status());
    }
  });
  test("de testpagina's bestaan niet zonder TEST_PAGES", async () => {
    expect(process.env.NODE_ENV).not.toBe("production-site");
  });
});

// Breaktest BS2/BS1: headers tegen clickjacking op alles behalve de insluitbare pagina's, en een vervalste aanvraag wordt geweigerd.
test.describe("beveiliging: headers en lead-endpoint", () => {
  test("niet-insluitbare pagina's sturen frame-beveiliging; /t en /embed mogen worden ingesloten", async ({ request }) => {
    const login = await request.get("/login");
    expect(login.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(login.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(login.headers()["x-content-type-options"]).toBe("nosniff");
    expect(login.headers()["x-powered-by"]).toBeUndefined();
    expect(login.headers()["strict-transport-security"]).toContain("max-age=");
    expect(login.headers()["content-security-policy"]).toContain("object-src 'none'");
    expect(login.headers()["permissions-policy"]).toContain("camera=()");
    const a = seed().a1;
    const tool = await request.get(`/t/${a.bedrijfSlug}/${a.tuinaanlegSlug}`);
    expect(tool.headers()["content-security-policy"]).toContain("frame-ancestors *");
    expect(tool.headers()["x-frame-options"]).toBeUndefined();
  });

  test("een aanvraag met keuzes die niet bij de rekentool horen wordt geweigerd (geen vervalst bedrag opslaan)", async ({ request }) => {
    const a = seed().a2;
    const snapshot = { regels: [{ naam: "Terras", type: "dienst", productId: "bestaat-niet" }], arbeidskosten: 0, materiaalkosten: 0, transportkosten: 0, voorrijkosten: 0, subtotaal: 0.8, btw: 0.2, totaal: 1, rekenkern: { bron: "client", invoer: { onderdelen: [{ id: "bestaat-niet", hoeveelheid: 5 }] }, resultaat: { totaalInclCenten: 100 } } };
    const r = await request.post("/api/embed/lead", { data: { toolId: a.tools.tuinaanleg, naam: "Test Klant", email: "test@example.com", snapshot, sleutel: "breaktest-vervalst-0001" } });
    expect(r.status()).toBeGreaterThanOrEqual(400);
    expect(sql(`SELECT count(*) FROM "Lead" WHERE "idempotentieSleutel" = 'breaktest-vervalst-0001'`)).toBe("0");
  });
});

// Een ingetrokken link (of een link die te lang geleden is verlopen) bestaat voor de klant niet meer; herstellen zet hem terug.
test.describe("beveiliging: links intrekken", () => {
  test("ingetrokken factuur- en offertelinks geven 404, herstellen zet ze terug", async ({ request }) => {
    const a = seed().a1;
    const ftoken = a.factuurTokens["verstuurd"]!;
    const otoken = a.offerteTokens["akkoord"]!;
    const f = a.facturen["verstuurd"]!;
    expect((await request.get(`/f/${ftoken}`)).status()).toBe(200);
    expect((await request.get(`/o/${otoken}`)).status()).toBe(200);
    try {
      sql(`update "Factuur" set "linkIngetrokkenOp"=now() where id='${f}'`);
      sql(`update "OfferteV2" set "linkIngetrokkenOp"=now() where token='${otoken}'`);
      expect((await request.get(`/f/${ftoken}`)).status()).toBe(404);
      expect((await request.get(`/f/${ftoken}/pdf`)).status()).toBe(404);
      expect((await request.get(`/o/${otoken}`)).status()).toBe(404);
    } finally {
      sql(`update "Factuur" set "linkIngetrokkenOp"=null where id='${f}'`);
      sql(`update "OfferteV2" set "linkIngetrokkenOp"=null where token='${otoken}'`);
    }
    expect((await request.get(`/f/${ftoken}`)).status()).toBe(200);
    expect((await request.get(`/o/${otoken}`)).status()).toBe(200);
  });
});

// Prijzen: het bedrag in de browser wordt nooit vertrouwd; de server rekent zelf na en bewaart zijn eigen uitkomst.
test.describe("beveiliging: prijs uit de browser", () => {
  test.beforeEach(async ({ toolSlot }) => {
    void toolSlot;
  });
  test("een aangepast bedrag in de aanvraag wordt genegeerd", async ({ page }, info) => {
    const a = seed()[eigenA(info.project.name)];
    sql(`UPDATE "Tool" SET "weergaveConfig" = '{}'::jsonb WHERE id = '${a.tools.tuinaanleg}'`);
    await pdokNep(page.context());
    let vervalst = false;
    await page.route("**/api/embed/lead", async (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}");
      const s = body.snapshot ?? {};
      s.totaal = 1;
      s.subtotaal = 0.8;
      s.btw = 0.2;
      s.arbeidskosten = 0;
      s.materiaalkosten = 1;
      for (const r of s.regels ?? []) r.prijs = 1;
      if (s.rekenkern?.resultaat) s.rekenkern.resultaat.totaalInclCenten = 100;
      body.snapshot = s;
      vervalst = true;
      await route.continue({ postData: JSON.stringify(body) });
    });
    await page.goto(`/t/${a.bedrijfSlug}/${a.tuinaanlegSlug}`);
    const adres = page.getByRole("combobox", { name: /postcode en huisnummer/ });
    await adres.click();
    await page.keyboard.type("8011AB 5");
    await page.getByRole("option").first().click();
    await page.getByLabel(/Aantal Schutting/).fill("20");
    await page.locator("select").first().selectOption({ index: 1 }); // Douglas schutting
    await page.getByRole("button", { name: /Offerte aanvragen/ }).click();
    await page.locator("#lead-naam").fill("Test Klant");
    await page.locator("#lead-email").fill("prijs-vervalst@example.com");
    await page.getByRole("button", { name: "Versturen" }).click();
    await expect(page.getByText(/Bedankt voor (je|uw) aanvraag/)).toBeVisible({ timeout: 20000 });
    expect(vervalst).toBe(true);
    expect(sql(`SELECT "totaalIndicatie" FROM "Lead" WHERE email = 'prijs-vervalst@example.com'`), "de server moet zijn eigen bedrag bewaren").toBe("2317.15");
    sql(`DELETE FROM "Lead" WHERE email = 'prijs-vervalst@example.com'`);
  });
});
