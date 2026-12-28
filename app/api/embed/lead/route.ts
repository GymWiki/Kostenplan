import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { teVeelVerzoeken } from "@/app/lib/rate-limit";
import { teVeelVerzoekenDb } from "@/app/lib/rate-limit-db";
import { maakLead } from "@/app/lib/lead-aanmaken";
import { planLeadMail } from "@/app/lib/mail/plan-lead-mail";
import { planReserveIngest } from "@/app/lib/reserve-ingest";

export const maxDuration = 30;

// Herhaalbare route voor het versturen van een aanvraag vanuit de rekentool
// (en voor de browser-wachtrij). Antwoorden:
//   200 { ok: true }                    lead staat erin (ook bij herhaling)
//   400/404 { ok: false, ... }          definitief: niet opnieuw proberen
//   503 { ok: false, tijdelijk: true }  tijdelijk (database weg): wél opnieuw
// Ruim genoeg voor ruim honderd onderdelen in één aanvraag.
const MAX_BYTES = 512 * 1024;
// Spambescherming: per IP en per rekentool. De klant (of de wachtrij in de browser) probeert het later opnieuw bij een 429.
const MAX_PER_IP_PER_MINUUT = 10;
const MAX_PER_TOOL_PER_10_MIN = 60;
const TE_DRUK = "Er komen nu te veel aanvragen binnen. Probeer het over een paar minuten opnieuw.";

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "onbekend";
  // In de testomgeving (TEST_PAGES=1) sturen alle tests vanaf hetzelfde IP aanvragen; daar geldt de IP-limiet niet.
  if (process.env.TEST_PAGES !== "1" && teVeelVerzoeken(`lead:ip:${ip}`, MAX_PER_IP_PER_MINUUT, 60_000)) {
    return NextResponse.json({ ok: false, tijdelijk: true, error: TE_DRUK }, { status: 429, headers: { "retry-after": "60" } });
  }
  // Ook in de database (geldt over alle serverinstanties): per IP maximaal 40 aanvragen per 10 minuten.
  if (await teVeelVerzoekenDb("lead-ip", ip, 40, 10 * 60_000)) {
    return NextResponse.json({ ok: false, tijdelijk: true, error: TE_DRUK }, { status: 429, headers: { "retry-after": "120" } });
  }
  let body: Record<string, unknown>;
  try {
    const tekst = await request.text();
    if (tekst.length > MAX_BYTES) return NextResponse.json({ ok: false, error: "Te groot." }, { status: 413 });
    // NUL-tekens kan de database niet opslaan; ze horen niet in een aanvraag en worden weggehaald.
    body = JSON.parse(tekst, (_k, v) => (typeof v === "string" ? v.replaceAll("\u0000", "") : v)) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Ongeldige aanvraag." }, { status: 400 });
  }
  if (!body || typeof body.toolId !== "string") {
    return NextResponse.json({ ok: false, error: "Ongeldige aanvraag." }, { status: 400 });
  }

  // Verborgen veld "website": een mens vult dat nooit in. Een bot wel: dan doen we alsof het gelukt is, zonder iets op te slaan.
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true });

  try {
    const recent = await prisma.lead.count({ where: { toolId: body.toolId, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } } });
    if (recent >= MAX_PER_TOOL_PER_10_MIN) {
      return NextResponse.json({ ok: false, tijdelijk: true, error: TE_DRUK }, { status: 429, headers: { "retry-after": "120" } });
    }
    const uitslag = await maakLead({
      toolId: body.toolId,
      naam: body.naam,
      email: body.email,
      telefoonnummer: body.telefoonnummer,
      snapshot: body.snapshot,
      sleutel: body.sleutel,
    });
    if (!uitslag.ok) {
      return NextResponse.json(
        { ok: false, error: uitslag.error, fieldErrors: uitslag.fieldErrors },
        { status: uitslag.error?.includes("niet (meer) beschikbaar") ? 404 : 400 }
      );
    }
    if (!uitslag.dubbel) planLeadMail(uitslag.leadId);
    // De app werkt: dit is een goed moment om aanvragen uit de reserve binnen te halen.
    planReserveIngest();
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[lead] opslaan mislukt, bezoeker probeert opnieuw", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, tijdelijk: true }, { status: 503 });
  }
}
