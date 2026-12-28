"use server";

import { revalidatePath } from "next/cache";
import { requireActiveCompany } from "@/app/lib/dal";
import { prismaBasis } from "@/app/lib/prisma";

export type LinkResultaat = { ok: true } | { ok: false; error: string };

// Trekt de publieke link van een offerte of factuur in (of herstelt hem). Alleen voor het eigen bedrijf; een onbekende of
// vreemde id geeft dezelfde melding. De klant ziet bij een ingetrokken link "Pagina niet gevonden".
export async function zetLinkIngetrokkenAction(soort: "offerte" | "factuur", id: string, ingetrokken: boolean): Promise<LinkResultaat> {
  const { company } = await requireActiveCompany();
  if (typeof id !== "string" || id.length === 0 || id.length > 64) return { ok: false, error: "Niet gevonden." };
  const data = { linkIngetrokkenOp: ingetrokken ? new Date() : null };
  const tekst = ingetrokken ? "Link voor de klant ingetrokken." : "Link voor de klant hersteld.";
  if (soort === "offerte") {
    const r = await prismaBasis.offerteV2.updateMany({ where: { id, companyId: company.id }, data });
    if (r.count === 0) return { ok: false, error: "Niet gevonden." };
    // "INGETROKKEN" staat al in de tijdlijn van offertes; bij herstel loggen we niets extra's.
    if (ingetrokken) await prismaBasis.offerteGebeurtenis.create({ data: { offerteId: id, soort: "INGETROKKEN", tekst } }).catch(() => {});
  } else {
    const r = await prismaBasis.factuur.updateMany({ where: { id, companyId: company.id }, data });
    if (r.count === 0) return { ok: false, error: "Niet gevonden." };
    await prismaBasis.factuurGebeurtenis.create({ data: { factuurId: id, soort: "NOTITIE", tekst } }).catch(() => {});
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
