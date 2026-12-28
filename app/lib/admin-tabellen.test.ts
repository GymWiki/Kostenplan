import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// De tabellen van het support-dashboard (interne statussen, auditlog, beheersessies) mogen alleen in de beheercode voorkomen: nooit in
// een query, prop of API-antwoord voor de hovenier. Een bestand dat er toch bij moet (bijv. een statuspagina die de interne status
// vertaalt naar Ontvangen / In behandeling / Klaar) wordt hier bewust aan de lijst toegevoegd.
const TOEGESTAAN = [
  /^app\/admin\//,
  /^app\/lib\/admin[^/]*\.(ts|tsx)$/,
  /^app\/lib\/actions\/admin(-inrichten)?\.ts$/,
  /^app\/lib\/prisma\.ts$/,
  /^app\/components\/dashboard\/admin-banner\.tsx$/,
  // Testomgeving: seed en reset van de testaccounts (beheerders-only, aangeroepen vanuit de beheerroute).
  /^app\/lib\/testomgeving\//,
  // De inrichting: alleen de verwerking (beheer) en de ene plek die de interne status vertaalt naar wat de hovenier mag zien.
  /^app\/lib\/import\//,
  /^app\/lib\/import-hovenier\.ts$/,
  /^app\/lib\/actions\/inrichten\.ts$/,
];
const VERBODEN = /\b(importJob|reviewSessie|adminAuditLog|adminSessie|adminInstelling|importJobs|reviewSessies)\b|\b(ImportJob|ReviewSessie|AdminAuditLog|AdminSessie|AdminInstelling)\b/;

function bestanden(dir: string, uit: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "generated" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) bestanden(p, uit);
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.(ts|tsx)$/.test(e.name)) uit.push(p);
  }
  return uit;
}

describe("interne tabellen", () => {
  it("komen alleen voor in de beheercode", () => {
    const fout: string[] = [];
    for (const f of bestanden("app")) {
      const rel = f.split(path.sep).join("/");
      if (TOEGESTAAN.some((r) => r.test(rel))) continue;
      const tekst = fs.readFileSync(f, "utf8");
      const m = tekst.match(VERBODEN);
      if (m) fout.push(`${rel}: ${m[0]}`);
    }
    expect(fout).toEqual([]);
  });
});

describe("admin-acties", () => {
  it("elke actie begint met requireAdmin()", () => {
    for (const bestand of ["app/lib/actions/admin.ts", "app/lib/actions/admin-inrichten.ts"]) {
    const tekst = fs.readFileSync(bestand, "utf8");
    const delen = tekst.split(/export async function /).slice(1);
    expect(delen.length).toBeGreaterThan(0);
    for (const d of delen) {
      const naam = d.split("(")[0];
      const eersteRegels = d.split("\n").slice(0, 3).join("\n");
      expect(eersteRegels, `${naam} moet met requireAdmin() beginnen`).toContain("await requireAdmin()");
    }
    }
  });

  it("alle pagina's onder /admin hangen onder de layout met requireAdmin()", () => {
    const layout = fs.readFileSync("app/admin/layout.tsx", "utf8");
    expect(layout).toContain("await requireAdmin()");
  });
});

// Wat de hovenier te zien krijgt (pagina's, meldingen, mails, API-antwoorden) noemt nergens hoe de inrichting werkt: alleen "ons team".
describe("hoveniertekst over de inrichting", () => {
  const VERBODEN_WOORDEN = /\b(AI|A\.I\.|kunstmatige intelligentie|taalmodel|LLM|Claude|Anthropic|Sonnet|confidence|zekerheid|bronrij|prompt)\b/i;
  const BESTANDEN = [
    "app/dashboard/inrichten/page.tsx",
    "app/dashboard/inrichten/inrichten-formulier.tsx",
    "app/dashboard/tools/inrichten-kaart.tsx",
    "app/lib/actions/inrichten.ts",
    "app/lib/mail/inrichten-mail.ts",
    "app/lib/import-hovenier.ts",
  ];
  const zonderOpmerkingen = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  it("bevat geen woorden die de werkwijze verraden", () => {
    for (const f of BESTANDEN) expect(zonderOpmerkingen(fs.readFileSync(f, "utf8")), f).not.toMatch(VERBODEN_WOORDEN);
  });
  it("de mailteksten noemen ons team en niets over de werkwijze", async () => {
    const t = fs.readFileSync("app/lib/mail/inrichten-mail.ts", "utf8");
    expect(t).toContain("Ons team");
  });
});
