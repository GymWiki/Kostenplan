"use server";

import { requireActiveCompany, requireActiveTool } from "@/app/lib/dal";
import { prisma, prismaBasis } from "@/app/lib/prisma";
import { bulkAudit } from "@/app/lib/bulk-audit";
import { leesAdminSessie } from "@/app/lib/admin-modus";
import { CONFLICT_MELDING, draftBasis, draftVanProduct, type ProductMetRelaties, type WerkzaamheidDraft } from "@/app/lib/werkzaamheid";
import { valideerDraft } from "@/app/lib/werkzaamheid-db";
import type { ProductMetRelaties as ProductMetInhoudType } from "@/app/lib/werkzaamheid";
import { PRODUCT_INCLUDE, schrijfDraft } from "@/app/lib/werkzaamheid-schrijf";

// Bulk-opslag voor de tabelmodus: alle gewijzigde onderdelen in ÉÉN transactie (alles of niets), met dezelfde schrijver als de
// autosave van het paneel. Voor een admin die namens een klant werkt komt er één logregel, niet één per rij.

export type BulkItem = { productId: string; draft: WerkzaamheidDraft; basis?: string; actief?: boolean };
export type BulkResultaat =
  | { ok: true; resultaten: Record<string, { ids: Record<string, string>; basis: string }> }
  | { ok: false; error: string; productId?: string; conflict?: boolean };

const MAX_ITEMS = 500;

export async function slaWerkzaamhedenBulkAction(items: BulkItem[]): Promise<BulkResultaat> {
  const { company } = await requireActiveCompany();
  if (!Array.isArray(items) || items.length === 0) return { ok: true, resultaten: {} };
  if (items.length > MAX_ITEMS) return { ok: false, error: "Te veel onderdelen in één keer." };
  if (new Set(items.map((i) => i.productId)).size !== items.length) return { ok: false, error: "Een onderdeel staat dubbel in de opslag." };

  for (const item of items) {
    const fout = valideerDraft(item.draft);
    if (fout) return { ok: false, error: fout, productId: item.productId };
  }

  const producten = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, tool: { companyId: company.id } },
    include: PRODUCT_INCLUDE,
  });
  const perId = new Map(producten.map((p) => [p.id, p]));
  for (const item of items) {
    const product = perId.get(item.productId);
    if (!product) return { ok: false, error: "Onderdeel niet gevonden.", productId: item.productId };
    if (item.basis !== undefined && item.basis !== draftBasis(draftVanProduct(product as unknown as ProductMetRelaties))) {
      return { ok: false, error: CONFLICT_MELDING, productId: item.productId, conflict: true };
    }
  }

  const sessie = await leesAdminSessie().catch(() => null);
  const ids: Record<string, Record<string, string>> = {};
  const schrijf = () =>
    prisma.$transaction(
      async (tx) => {
        for (const item of items) {
          const product = perId.get(item.productId)!;
          const eigen: Record<string, string> = {};
          await schrijfDraft(tx, product, item.draft, eigen);
          if (item.actief !== undefined && item.actief !== product.actief) {
            await tx.product.update({ where: { id: product.id }, data: { actief: item.actief } });
          }
          ids[product.id] = eigen;
        }
      },
      { timeout: 30000, maxWait: 10000 }
    );
  try {
    if (sessie) await bulkAudit.run(true, schrijf);
    else await schrijf();
  } catch (e) {
    console.error("[bulk-opslag] mislukt", e);
    return { ok: false, error: "Opslaan mislukt. Er is niets gewijzigd; probeer het opnieuw." };
  }

  if (sessie) {
    await prismaBasis.adminAuditLog
      .create({
        data: {
          adminUserId: sessie.adminUserId,
          adminEmail: sessie.adminEmail,
          companyId: sessie.companyId,
          model: "Product",
          actie: "bulk-update",
          nieuw: { rijen: items.length, onderdelen: items.map((i) => i.productId).slice(0, 50) },
        },
      })
      .catch((e) => console.error("[admin-audit] bulk loggen mislukt", e));
  }

  const nu = await prisma.product.findMany({ where: { id: { in: items.map((i) => i.productId) } }, include: PRODUCT_INCLUDE });
  const resultaten: Record<string, { ids: Record<string, string>; basis: string }> = {};
  for (const p of nu) resultaten[p.id] = { ids: ids[p.id] ?? {}, basis: draftBasis(draftVanProduct(p as unknown as ProductMetRelaties)) };
  return { ok: true, resultaten };
}

// De tabelmodus start met de actuele stand uit de database (na het wachten op openstaande opslagen), zodat rijen die het paneel net
// heeft aangemaakt hun echte id hebben.
export async function laadWerkzaamhedenAction(toolId: string): Promise<{ ok: true; producten: ProductMetInhoudType[] } | { ok: false; error: string }> {
  await requireActiveTool(toolId);
  const producten = await prisma.product.findMany({ where: { toolId }, orderBy: { order: "asc" }, take: 200, include: PRODUCT_INCLUDE });
  return { ok: true, producten: producten as unknown as ProductMetInhoudType[] };
}
