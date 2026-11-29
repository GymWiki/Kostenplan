import { NextResponse } from "next/server";
import { prismaBasis } from "@/app/lib/prisma";
import { laadPubliekeOfferte } from "@/app/lib/offerte/publiek";
import { zorgVoorGetekendePdf } from "@/app/lib/offerte/publiek-acties";
import { bestandsnaam } from "@/app/lib/offerte/weergave";
import { maakOffertePdf } from "@/app/lib/offerte/pdf";
import { maakPrintToken } from "@/app/lib/offerte/pdf-token";
import type { OfferteInhoud } from "@/app/lib/offerte/model";

export const runtime = "nodejs";
export const maxDuration = 60;

// PDF voor de klant: de verstuurde versie exact zoals verstuurd, of (met ?getekend=1) de getekende PDF na akkoord.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const url = new URL(req.url);
  const o = await laadPubliekeOfferte(token, Number(url.searchParams.get("v")) || undefined);
  if (!o || o.status === "INGETROKKEN") return new NextResponse("Niet gevonden", { status: 404 });
  const antwoord = (b: Uint8Array | Buffer, getekend: boolean) =>
    new NextResponse(new Uint8Array(b), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(getekend ? bestandsnaam(o.inhoud).replace(/\.pdf$/, " – getekend.pdf") : bestandsnaam(o.inhoud))}`, "cache-control": "private, no-store" } });
  if (url.searchParams.get("getekend")) {
    if (!o.akkoord) return new NextResponse("Nog niet getekend", { status: 404 });
    const pdf = await zorgVoorGetekendePdf(o.id, url.origin);
    return pdf ? antwoord(pdf, true) : new NextResponse("De getekende PDF is nog niet klaar.", { status: 503 });
  }
  const v = await prismaBasis.offerteVersie.findFirst({ where: { offerteId: o.id, versie: o.versie, OR: [{ vergrendeld: true }, { pdfHash: { not: null } }] }, select: { pdfData: true, inhoud: true } });
  if (!v) return new NextResponse("Niet gevonden", { status: 404 });
  if (v.pdfData) return antwoord(v.pdfData, false);
  // Verstuurde versie zonder bewaarde PDF (bv. oudere offerte): de inhoud is vergrendeld, dus opnieuw maken geeft hetzelfde document.
  try {
    return antwoord(await maakOffertePdf(`${url.origin}/offerte-print/${maakPrintToken({ k: "versie", o: o.id, v: o.versie })}`, v.inhoud as unknown as OfferteInhoud), false);
  } catch (e) {
    console.error("[offerte] klant-PDF mislukt", e);
    return new NextResponse("De PDF kon niet worden gemaakt. Probeer het later opnieuw.", { status: 500 });
  }
}
