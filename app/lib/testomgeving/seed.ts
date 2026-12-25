import "server-only";

import { randomBytes } from "node:crypto";
import { prismaBasis } from "@/app/lib/prisma";
import { HOVENIER_PRESETS, presetNaarDraft } from "@/app/lib/presets";
import { productCreateData } from "@/app/lib/werkzaamheid-db";
import { AFZENDER_OK, factuurInhoud, regel } from "@/app/lib/factuur/test-helpers";
import { berekenTotalen } from "@/app/lib/offerte/bereken";
import type { OfferteInhoud } from "@/app/lib/offerte/model";
import { TEST_ACCOUNTS, testAccount, testGebruikerEmail, testGebruikerId, type TestSleutel } from "./accounts";

// Seed en reset van de testaccounts. Alles hier gebeurt via prismaBasis (zonder auditlog per rij): start en reset staan als één regel
// in het auditlog, zie app/lib/actions/testomgeving.ts. Het raakt alleen bedrijven met isTest = true.
const db = prismaBasis;
const dag = (plus: number) => new Date(Date.now() + plus * 86_400_000);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const token = () => randomBytes(24).toString("base64url");

async function maakTool(companyId: string, naam: string, slug: string, presets: string[], order: number, opties: { status?: "GEPUBLICEERD" | "CONCEPT"; werkgebied?: unknown } = {}) {
  const t = await db.tool.create({ data: { companyId, naam, slug, status: opties.status ?? "GEPUBLICEERD", order } });
  await db.branding.create({ data: { toolId: t.id, toonTelefoonnummer: true, telefoonnummer: "06 12345678", toonEmail: true } });
  await db.costSettings.create({ data: { toolId: t.id } });
  let i = 0;
  const productIds: string[] = [];
  for (const pid of presets) {
    const p = HOVENIER_PRESETS.find((x) => x.id === pid)!;
    const prod = await db.product.create({ data: productCreateData(t.id, presetNaarDraft(p, "DAGDEEL"), p, i++, {}) });
    productIds.push(prod.id);
  }
  return { id: t.id, productIds };
}

let offerteTeller = 0;
// Een lead, optioneel met offerte (v2) en akkoord.
async function lead(c: { companyId: string; toolId: string; toolNaam: string; productId?: string; prefix: string; afzender?: Partial<typeof AFZENDER_OK> }, o: { naam: string; status?: "NIEUW" | "IN_BEHANDELING" | "OFFERTE_VERSTUURD" | "GEWONNEN" | "VERLOREN"; offerte?: "CONCEPT" | "VERSTUURD" | "VERLOPEN" | "AFGEWEZEN" | "GEACCEPTEERD"; zakelijk?: boolean; extra?: Record<string, unknown>; ouderDagen?: number }) {
  const l = await db.lead.create({
    data: {
      companyId: c.companyId,
      toolId: c.toolId,
      toolNaamSnapshot: c.toolNaam,
      naam: o.naam,
      email: `${o.naam.toLowerCase().replace(/[^a-z]+/g, ".")}@example.nl`,
      telefoonnummer: "06 87654321",
      status: o.status ?? "NIEUW",
      totaalIndicatie: 4537.97,
      createdAt: dag(-(o.ouderDagen ?? 3)),
      idempotentieSleutel: `${c.prefix}-${randomBytes(12).toString("hex")}`,
      snapshot: { regels: [{ naam: "Bestrating / terras", type: "dienst", aantal: 24, eenheid: "m²", materiaal: "Gebakken klinkers", prijs: 3750.4, productId: c.productId }], arbeidskosten: 1500, materiaalkosten: 2100, transportkosten: 150, voorrijkosten: 35, subtotaal: 3750.4, btw: 787.58, totaal: 4537.97 },
      ...(o.extra ?? {}),
    },
  });
  let offerte: { id: string; versieId: string; inhoud: OfferteInhoud } | null = null;
  if (o.offerte) {
    const regels = [
      regel("a", "Bestrating terras, gebakken klinkers", 24, 7345, 21, { eenheid: "m²", soort: "materiaal" }),
      regel("b", "Arbeid bestrating", 6, 21000, 21, { eenheid: "dagdeel", soort: "arbeid" }),
      regel("c", "Haag planten, Carpinus betulus", 17, 1899, 9, { eenheid: "stuks", soort: "planten" }),
      { ...regel("d", "Grondwerk en afvoer", 1, 40000, 21), type: "stelpost" as const },
      { ...regel("e", "Verlichting", 1, 25000, 21), type: "optioneel" as const },
    ];
    const nummer = `2026-${String(100 + ++offerteTeller).padStart(4, "0")}`;
    const base = factuurInhoud({ zakelijk: o.zakelijk, afzender: c.afzender, kor: Boolean(c.afzender?.korActief) });
    const inhoud = { ...base, factuur: undefined, nummer, versie: 1, klant: { ...base.klant, naam: o.naam, email: l.email }, secties: [{ id: "s1", titel: "Tuin Kerkstraat 5", regels }], betaaltermijnen: [{ label: "Aanbetaling", percentage: 30 }, { label: "Bij oplevering", percentage: 70 }], voorwaarden: [], herroeping: { aan: false, tekst: "" } } as unknown as OfferteInhoud;
    const t = berekenTotalen({ ...inhoud, secties: [{ id: "s1", titel: "x", regels: regels.filter((r) => r.type !== "optioneel") }] });
    const verstuurd = o.offerte !== "CONCEPT";
    const geldigTot = o.offerte === "VERLOPEN" ? dag(-5) : dag(25);
    const rij = await db.offerteV2.create({
      data: {
        companyId: c.companyId, leadId: l.id, nummer, token: token(),
        status: o.offerte === "VERLOPEN" ? "VERSTUURD" : o.offerte,
        verstuurdOp: verstuurd ? dag(-12) : null,
        geldigTot: o.offerte === "CONCEPT" ? null : geldigTot,
        versies: { create: { versie: 1, inhoud: { ...inhoud, geldigTot: iso(geldigTot) } as object, totaalExclCenten: t.totaalExcl, totaalInclCenten: t.totaalIncl, vergrendeld: verstuurd, verstuurdOp: verstuurd ? dag(-12) : null, pdfHash: verstuurd ? "testhash" : null } },
        gebeurtenissen: verstuurd ? { create: [{ soort: "VERZONDEN", versieNummer: 1 }, ...(o.offerte === "AFGEWEZEN" ? [{ soort: "AFGEWEZEN" as const, versieNummer: 1, tekst: "Te duur" }] : []), ...(o.offerte === "GEACCEPTEERD" ? [{ soort: "BEKEKEN" as const, versieNummer: 1 }, { soort: "AKKOORD" as const, versieNummer: 1 }] : [])] } : undefined,
      },
      include: { versies: true },
    });
    if (o.offerte === "GEACCEPTEERD") {
      await db.offerteAkkoord.create({ data: { offerteId: rij.id, versieId: rij.versies[0].id, naam: o.naam, versieNummer: 1, gekozenRegelIds: ["e"], totaalInclCenten: berekenTotalen(inhoud, ["e"]).totaalIncl, pdfHash: "testhash" } });
    }
    offerte = { id: rij.id, versieId: rij.versies[0].id, inhoud };
  }
  return { id: l.id, offerteId: offerte?.id ?? null, inhoud: offerte?.inhoud ?? null };
}

const toolsPerAccount: Record<TestSleutel, { naam: string; slug: string; presets: string[] }[]> = {
  pro: [
    { naam: "Tuinaanleg", slug: "tuinaanleg", presets: ["schutting", "bestrating", "graszoden"] },
    { naam: "Tuinonderhoud", slug: "onderhoud", presets: ["tuinonderhoud"] },
  ],
  gratis: [{ naam: "Tuinaanleg", slug: "tuinaanleg", presets: ["schutting", "bestrating", "graszoden"] }],
  leeg: [],
};

// Verwijdert alle data van het testbedrijf (maar nooit van een bedrijf zonder isTest) en maakt het opnieuw aan. Het testbedrijf
// en de testgebruiker blijven bestaan, zodat links en de admin-sessie blijven werken.
export async function resetTestBedrijf(sleutel: TestSleutel): Promise<{ companyId: string }> {
  const acc = testAccount(sleutel);
  const uid = testGebruikerId(sleutel);
  await db.user.upsert({
    where: { id: uid },
    update: {},
    create: { id: uid, email: testGebruikerEmail(sleutel), onboardingVoortgang: { create: { bestaand: acc.metData, rondleiding: acc.metData ? "overgeslagen" : null, checklistGesloten: acc.metData } } },
  });

  const bestaand = await db.company.findFirst({ where: { testSleutel: sleutel, isTest: true }, select: { id: true } });
  if (bestaand) {
    // Alleen dit testbedrijf: eerst de dochters, dan het bedrijf zelf (cascade ruimt de rest op).
    await db.testMail.deleteMany({ where: { companyId: bestaand.id } });
    await db.company.delete({ where: { id: bestaand.id } });
  }
  const c = await db.company.create({
    data: {
      naam: acc.naam,
      slug: `test-${sleutel}`,
      createdBy: uid,
      isTest: true,
      testSleutel: sleutel,
      subscriptionTier: acc.tier,
      subscriptionStatus: acc.tier === "PRO" ? "ACTIVE" : "GEEN",
      onboardingVoltooid: acc.metData,
      onboardingPortaalBekeken: acc.metData,
      members: { create: { userId: uid } },
    },
  });
  // Een lopende beheerssessie op het oude testbedrijf blijft werken: die wijst nu naar het nieuwe.
  if (bestaand) await db.adminSessie.updateMany({ where: { companyId: bestaand.id }, data: { companyId: c.id } });
  if (!acc.metData) return { companyId: c.id };

  const A = AFZENDER_OK;
  await db.offerteGegevens.create({
    data: { companyId: c.id, handelsnaam: acc.naam, kvkNummer: A.kvkNummer, adresRegel: A.adresRegel, postcode: A.postcode, plaats: A.plaats, btwId: A.btwId, korActief: false, iban: A.iban, ibanTenaamstelling: acc.naam, telefoon: A.telefoon, email: testGebruikerEmail(sleutel), contactNaam: A.contactNaam, contactFunctie: A.contactFunctie },
  });
  const tools: { id: string; naam: string; productIds: string[] }[] = [];
  let volgorde = 0;
  for (const t of toolsPerAccount[sleutel]) tools.push({ naam: t.naam, ...(await maakTool(c.id, t.naam, `${t.slug}-test-${sleutel}`, t.presets, volgorde++)) });
  const hoofd = tools[0];
  const ctx = { companyId: c.id, toolId: hoofd.id, toolNaam: hoofd.naam, productId: hoofd.productIds[0], prefix: `test-${sleutel}` };
  await lead(ctx, { naam: "Test Klant Nieuw" });
  await lead(ctx, { naam: "Test Klant Contact", status: "IN_BEHANDELING" });
  if (sleutel === "pro") {
    await lead(ctx, { naam: "Test Klant Offerte Concept", status: "IN_BEHANDELING", offerte: "CONCEPT" });
    await lead(ctx, { naam: "Test Klant Offerte Verstuurd", status: "OFFERTE_VERSTUURD", offerte: "VERSTUURD" });
  }
  return { companyId: c.id };
}

// Het testbedrijf bestaat altijd; bij de eerste keer wordt het gezaaid.
export async function zorgVoorTestBedrijf(sleutel: TestSleutel): Promise<{ companyId: string }> {
  const bestaand = await db.company.findFirst({ where: { testSleutel: sleutel, isTest: true }, select: { id: true } });
  return bestaand ? { companyId: bestaand.id } : resetTestBedrijf(sleutel);
}

export const ALLE_TEST_ACCOUNTS = TEST_ACCOUNTS;
