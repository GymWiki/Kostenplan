import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Ontvangt de meldingen van de browser over de strengere CSP (alleen meten). We loggen alleen welke regel en welke bron,
// zonder volledige URL's met zoekopdrachten, zodat er geen persoonsgegevens of tokens in het logboek komen.
const kort = (v: unknown) => (typeof v === "string" ? v.split("?")[0].slice(0, 120) : undefined);

export async function POST(request: Request) {
  try {
    const tekst = await request.text();
    if (tekst.length > 8_000) return new NextResponse(null, { status: 413 });
    const json = JSON.parse(tekst) as Record<string, unknown>;
    const r = (json["csp-report"] ?? (Array.isArray(json) ? (json[0] as { body?: unknown })?.body : json)) as Record<string, unknown> | undefined;
    if (r) console.warn("[csp]", { regel: kort(r["violated-directive"] ?? r.effectiveDirective), bron: kort(r["blocked-uri"] ?? r.blockedURL), pagina: kort(r["document-uri"] ?? r.documentURL) });
  } catch {
    // Onleesbare melding: negeren.
  }
  return new NextResponse(null, { status: 204 });
}
