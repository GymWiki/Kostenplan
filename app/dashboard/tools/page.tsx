import type { Metadata } from "next";
import { requireActiveCompany, canCreateTool, listToolsVoorCompany } from "@/app/lib/dal";
import { prisma } from "@/app/lib/prisma";
import { getToolUrl } from "@/app/lib/url";
import { effectiveTier, PLAN_LIMITS } from "@/app/lib/subscription";
import { bouwStatistiek } from "@/app/lib/weergave/statistiek";
import { RekentoolsLijst } from "./rekentools-lijst";
import { laadInrichtStatus } from "@/app/lib/import-hovenier";
import { InrichtKaart } from "./inrichten-kaart";
import { isPreviewBeperkt, previewStatus, previewTekst } from "@/app/lib/preview";

export const metadata: Metadata = { title: "Rekentools" };

export default async function ToolsOverzichtPage({
  searchParams,
}: {
  searchParams: Promise<{ verwijderd?: string; naam?: string; nieuw?: string }>;
}) {
  const { company } = await requireActiveCompany();
  const { verwijderd, naam, nieuw } = await searchParams;
  const tier = effectiveTier(company);

  const [tools, inrichtStatus] = await Promise.all([listToolsVoorCompany(company.id), laadInrichtStatus(company.id)]);
  const beginVanMaand = new Date();
  beginVanMaand.setDate(1);
  beginVanMaand.setHours(0, 0, 0, 0);

  const dertigDagenGeleden = new Date();
  dertigDagenGeleden.setDate(dertigDagenGeleden.getDate() - 30);
  const [magNieuweTool, toolUrls, leadsPerTool, nieuwePerToolRijen, statRijen] = await Promise.all([
    canCreateTool(company.id, tier),
    Promise.all(tools.map((tool) => getToolUrl(company.slug, tool.slug))),
    prisma.lead.groupBy({
      by: ["toolId"],
      where: { companyId: company.id, createdAt: { gte: beginVanMaand } },
      _count: { _all: true },
    }),
    prisma.lead.groupBy({
      by: ["toolId"],
      where: { companyId: company.id, status: "NIEUW" },
      _count: { _all: true },
    }),
    prisma.analyticsEvent.groupBy({
      by: ["toolId", "type", "weergave", "plaatsing"],
      where: { companyId: company.id, createdAt: { gte: dertigDagenGeleden }, type: { in: ["VISIT", "ONDERDEEL_TOEGEVOEGD", "AANVRAAG_VERSTUURD", "LEAD"] } },
      _count: { _all: true },
    }),
  ]);
  const statistiek = bouwStatistiek(statRijen.map((r) => ({ toolId: r.toolId, type: r.type, weergave: r.weergave, plaatsing: r.plaatsing, aantal: r._count._all })));
  const perTool = new Map(leadsPerTool.map((r) => [r.toolId, r._count._all]));
  const nieuwePerTool = new Map(nieuwePerToolRijen.map((r) => [r.toolId, r._count._all]));

  return (
    <>
    <InrichtKaart status={inrichtStatus?.status ?? null} />
    <RekentoolsLijst
      tools={tools.map((t, i) => ({
        id: t.id,
        naam: t.naam,
        // Zonder Plus of Pro is een rekentool alleen een voorbeeld: hij staat dan nooit echt op je website.
        live: t.status === "GEPUBLICEERD" && PLAN_LIMITS[tier].publiceren,
        voorbeeld: isPreviewBeperkt(previewStatus(t.previewVerlooptOp, tier)) ? previewTekst(previewStatus(t.previewVerlooptOp, tier)) : undefined,
        aantalWerkzaamheden: t._count.products,
        leadsDezeMaand: perTool.get(t.id) ?? 0,
        nieuweLeads: nieuwePerTool.get(t.id) ?? 0,
        toolUrl: toolUrls[i],
        statistiek: statistiek.get(t.id),
      }))}
      magNieuweTool={magNieuweTool}
      startNieuw={nieuw === "1"}
      limiet={PLAN_LIMITS[tier].maxActiveTools}
      verwijderd={verwijderd && naam ? { id: verwijderd, naam } : null}
    />
    </>
  );
}
