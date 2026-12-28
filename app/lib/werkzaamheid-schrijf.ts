import { parseGetal } from "@/app/lib/sjablonen";
import { methodeNaarInstelling, methodeVanProduct, type WerkzaamheidDraft } from "@/app/lib/werkzaamheid";
import { rijData } from "@/app/lib/werkzaamheid-db";
import type { Prisma } from "@/app/generated/prisma/client";
import type { prisma } from "@/app/lib/prisma";

// De transactie-client van de uitgebreide (auditerende) prisma-client.
export type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

// Gedeelde schrijver voor één onderdeel: gebruikt door de autosave van het paneel (saveWerkzaamheidAction) en door de
// tabelmodus (bulk, in één transactie). Staat bewust buiten een "use server"-bestand: het is geen server action.

export const PRODUCT_INCLUDE = {
  materiaalCategorieen: { orderBy: { order: "asc" as const }, include: { materialen: { orderBy: { order: "asc" as const } } } },
  extraOpties: { orderBy: { order: "asc" as const } },
};

export type ProductMetInhoud = Prisma.ProductGetPayload<{ include: typeof PRODUCT_INCLUDE }>;

export async function schrijfDraft(
  tx: Tx,
  product: ProductMetInhoud,
  draft: WerkzaamheidDraft,
  ids: Record<string, string>
): Promise<void> {
  const huidigeMethode = methodeVanProduct(product);
  const instelling = draft.methode && draft.methode !== huidigeMethode ? methodeNaarInstelling(draft.methode) : null;
  const tempo = parseGetal(draft.productiviteit, 0);

  await tx.product.update({
    where: { id: product.id },
    data: {
      naam: draft.naam.trim(),
      productiviteit: tempo > 0 ? tempo : null,
      ...(draft.werktempoEenheid !== undefined ? { werktempoEenheid: draft.werktempoEenheid } : {}),
      transportPerDag: draft.transportPerDag,
      ...(instelling
        ? {
            sjabloon: instelling.sjabloon,
            eenheid: instelling.eenheid,
            sjabloonConfig: instelling.sjabloonConfig as Prisma.InputJsonValue,
          }
        : {}),
    },
  });

  let categorie = product.materiaalCategorieen[0];
  if (!categorie) {
    const nieuw = await tx.materialCategory.create({
      data: { productId: product.id, naam: "Materiaal", verplicht: true, order: 0, displayMode: draft.groepWeergave ?? null },
      include: { materialen: true },
    });
    categorie = nieuw;
  } else if (draft.groepWeergave !== undefined && draft.groepWeergave !== categorie.displayMode) {
    await tx.materialCategory.update({ where: { id: categorie.id }, data: { displayMode: draft.groepWeergave } });
  }

  const bestaande = new Set(categorie.materialen.map((m) => m.id));
  const behouden = new Set(draft.materialen.map((r) => r.id).filter((id): id is string => !!id && bestaande.has(id)));
  const weg = [...bestaande].filter((id) => !behouden.has(id));
  if (weg.length > 0) {
    await tx.materialOption.deleteMany({ where: { id: { in: weg }, materialCategoryId: categorie.id } });
  }

  for (const [i, r] of draft.materialen.entries()) {
    const data = rijData(draft, r);
    if (r.id && bestaande.has(r.id)) {
      await tx.materialOption.update({ where: { id: r.id }, data: { ...data, order: i } });
      ids[r.sleutel] = r.id;
    } else {
      const gemaakt = await tx.materialOption.create({
        data: { ...data, materialCategoryId: categorie.id, order: i },
        select: { id: true },
      });
      ids[r.sleutel] = gemaakt.id;
    }
  }

  // Extra vragen en toeslagen: alleen als de draft ze meestuurt.
  if (draft.extras) {
    const bestaandeExtras = new Set(product.extraOpties.map((e) => e.id));
    const behoudenExtras = new Set(draft.extras.map((e) => e.id).filter((id): id is string => !!id && bestaandeExtras.has(id)));
    const wegExtras = [...bestaandeExtras].filter((id) => !behoudenExtras.has(id));
    if (wegExtras.length > 0) await tx.extraOption.deleteMany({ where: { id: { in: wegExtras }, productId: product.id } });
    for (const [i, e] of draft.extras.entries()) {
      const vervangt = parseGetal(e.vervangt ?? "", 0);
      const data = {
        naam: e.naam.trim(),
        prijs: parseGetal(e.prijs, 0),
        type: e.type,
        altijd: e.altijd,
        vervangtHoeveelheid: vervangt > 0 ? vervangt : null,
        ...(e.actief !== undefined ? { actief: e.actief } : {}),
        order: i,
      };
      if (e.id && bestaandeExtras.has(e.id)) {
        await tx.extraOption.update({ where: { id: e.id }, data });
        ids[e.sleutel] = e.id;
      } else {
        const gemaakt = await tx.extraOption.create({ data: { ...data, productId: product.id }, select: { id: true } });
        ids[e.sleutel] = gemaakt.id;
      }
    }
  }

  // Bandbreedte-prijzen tonen vraagt dat de rekentool in een bandbreedtemodus
  // staat; staat die uit, dan zetten we 'm op "per werkzaamheid".
  if (draft.bandbreedte) {
    await tx.costSettings.updateMany({
      where: { toolId: product.toolId, bandbreedteModus: "GEEN" },
      data: { bandbreedteModus: "PER_PRODUCT" },
    });
  }
}
