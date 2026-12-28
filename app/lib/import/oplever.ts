import "server-only";

import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/app/lib/prisma";
import { draftSchema } from "@/app/lib/draft";
import { presetById } from "@/app/lib/presets";
import { PRODUCT_ICONS } from "@/app/lib/icons";
import { generateUniqueToolSlug } from "@/app/lib/slug";
import { effectiveTier } from "@/app/lib/subscription";
import { previewVerlooptOpVanaf } from "@/app/lib/preview";
import { NIEUWE_REKENTOOL_WEERGAVE } from "@/app/lib/weergave/config";
import { productCreateData } from "@/app/lib/werkzaamheid-db";
import { werkgebiedInstellingenSchema } from "@/app/lib/werkgebied/schema";
import { beoordeelConcept } from "./beoordeel";
import { Vragenlijst } from "./vragenlijst";

// "Op Klaar zetten": van het goedgekeurde concept een echte rekentool maken in het account van de hovenier. Met Pro is hij meteen volledig
// van de hovenier (bewerken, live zetten, insluiten). Zonder Pro wordt het een voorbeeld dat 14 dagen te bekijken en uit te proberen is;
// de database beperkt het dan (zie de migratie preview_beperking), behalve voor dit ene schrijfmoment.
export type OpleverUitkomst = { ok: true; toolId: string; voorbeeld: boolean } | { ok: false; fout: string };

export async function maakToolUitConcept(jobId: string, nu = new Date()): Promise<OpleverUitkomst> {
  const job = await prisma.importJob.findUnique({ where: { id: jobId }, include: { company: true } });
  if (!job) return { ok: false, fout: "Deze aanvraag bestaat niet." };
  if (job.toolId && job.status === "KLAAR") return { ok: true, toolId: job.toolId, voorbeeld: false };
  if (job.status !== "CONCEPT" && job.status !== "IN_REVIEW") return { ok: false, fout: "Deze aanvraag staat niet in review." };

  const concept = draftSchema.safeParse(job.conceptDraft);
  const vragen = Vragenlijst.safeParse(job.vragenlijst);
  if (!concept.success || !vragen.success) return { ok: false, fout: "Het concept of de vragenlijst is onvolledig." };
  const draft = concept.data;
  const v = vragen.data;

  const problemen = beoordeelConcept(draft);
  if (problemen.length > 0) return { ok: false, fout: `Er is nog iets niet in orde: ${problemen[0].onderdeel ? `${problemen[0].onderdeel}: ` : ""}${problemen[0].tekst}` };
  const goedgekeurd = new Set(Array.isArray(job.goedgekeurd) ? (job.goedgekeurd as string[]) : []);
  const nietGoedgekeurd = draft.calculator.werkzaamheden.filter((w) => !goedgekeurd.has(w.id));
  if (nietGoedgekeurd.length > 0) return { ok: false, fout: `Keur eerst alle onderdelen goed (nog ${nietGoedgekeurd.length}).` };
  const open = await prisma.importVraag.count({ where: { importJobId: jobId, beantwoordOp: null } });
  if (open > 0) return { ok: false, fout: "Er staat nog een vraag aan de hovenier open." };

  const pro = effectiveTier(job.company) === "PRO";
  const minimum = v.minimumkosten !== null && v.minimumkosten > 0 ? werkgebiedInstellingenSchema.parse({ minimum: { aan: true, bedragEuro: v.minimumkosten, gedrag: "TARIEF" } }) : null;

  const toolId = await prisma.$transaction(async (tx) => {
    // Alleen binnen deze transactie mag een voorbeeld worden gevuld.
    await tx.$executeRaw`select set_config('kostenplan.preview_schrijven', 'on', true)`;
    const bestaand = await tx.tool.findFirst({ where: { companyId: job.companyId, importSleutel: `inrichting-${job.id}` }, select: { id: true } });
    if (bestaand) return bestaand.id;
    const tool = await tx.tool.create({
      data: {
        companyId: job.companyId,
        naam: draft.calculator.name,
        slug: await generateUniqueToolSlug(job.companyId, draft.calculator.name, tx),
        importSleutel: `inrichting-${job.id}`,
        weergaveConfig: NIEUWE_REKENTOOL_WEERGAVE as Prisma.InputJsonValue,
        order: await tx.tool.count({ where: { companyId: job.companyId } }),
        previewVerlooptOp: pro ? null : previewVerlooptOpVanaf(nu),
        ...(minimum ? { werkgebied: minimum as unknown as Prisma.InputJsonValue } : {}),
        costSettings: {
          create: {
            arbeidStapEenheid: "UUR",
            gebruiktAccountArbeidTarief: false,
            arbeidTariefUur: v.uurtarief,
            gebruiktAccountVoorrijTarief: false,
            voorrijTarief: v.voorrijkosten,
            transportTarief: draft.tarieven.transport,
            gebruiktAccountBtw: false,
            btwPercentage: v.btw,
          },
        },
        branding: { create: { primaireKleur: draft.company.colors.primair } },
      },
    });
    for (const [i, w] of draft.calculator.werkzaamheden.entries()) {
      const preset = w.presetId ? presetById(w.presetId) : undefined;
      const icoon = preset?.icoon ?? (w.icoon && PRODUCT_ICONS[w.icoon] ? w.icoon : null);
      await tx.product.create({ data: productCreateData(tool.id, w.draft, { uitleg: preset?.uitleg ?? null, icoon }, i, { actief: w.actief }) });
    }
    return tool.id;
  });

  await prisma.importJob.update({ where: { id: jobId }, data: { toolId, status: "KLAAR", klaarOp: nu } });
  return { ok: true, toolId, voorbeeld: !pro };
}
