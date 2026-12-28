import { parseWeergaveConfig } from "@/app/lib/weergave/config";
import type { Metadata } from "next";
import { getMateriaalOptiesVoorEngineVelden, getToolCostSettings, requireActiveTool } from "@/app/lib/dal";
import { prisma } from "@/app/lib/prisma";
import { effectiveTier } from "@/app/lib/subscription";
import { alleVeldenVanConfig, parseCalculatorConfig, publicCalculatorConfig } from "@/app/lib/calculator-engine";
import { parseLeadFormConfig, parseResultaatConfig } from "@/app/lib/tools";
import { isActief, resolveWerkgebied } from "@/app/lib/werkgebied/schema";
import { VoorbeeldClient } from "./voorbeeld-client";
import { notFound } from "next/navigation";
import { previewStatus } from "@/app/lib/preview";

export const metadata: Metadata = { title: "Voorbeeld", robots: { index: false, follow: false } };

// De echte klant-rekentool voor de editor: dezelfde Calculator-component en
// dezelfde rekenlogica als /t/…, maar zonder publicatie-check en met de
// gegevens die de editor live doorgeeft (postMessage). Staat bewust buiten
// /dashboard zodat de app-navigatie er niet omheen komt, en wordt in een
// iframe getoond zodat de breakpoints (mobiel/desktop) echt kloppen.
export default async function VoorbeeldPage({ params, searchParams }: { params: Promise<{ toolId: string }>; searchParams: Promise<{ modus?: string }> }) {
  const { toolId } = await params;
  const { modus } = await searchParams;
  const { tool, company, user } = await requireActiveTool(toolId);
  // Een verlopen voorbeeld (gratis account) is niet meer te bekijken, ook niet met de rechtstreekse link.
  if (previewStatus(tool.previewVerlooptOp, effectiveTier(company)).soort === "verlopen") notFound();

  const [products, branding, costSettings] = await Promise.all([
    prisma.product.findMany({
      where: { toolId },
      orderBy: { order: "asc" },
      take: 200,
      include: {
        materiaalCategorieen: { orderBy: { order: "asc" }, include: { materialen: { orderBy: { order: "asc" } } } },
        extraOpties: { orderBy: { order: "asc" } },
      },
    }),
    prisma.branding.findUnique({ where: { toolId } }),
    getToolCostSettings(toolId, company),
  ]);

  const werkgebied = resolveWerkgebied(company.werkgebied, tool.werkgebied);
  let engine = null;
  if (tool.activeCalculatorConfigId) {
    const actief = await prisma.calculatorConfig.findUnique({ where: { id: tool.activeCalculatorConfigId } });
    if (actief) {
      const config = publicCalculatorConfig(parseCalculatorConfig(actief.config));
      const ids = alleVeldenVanConfig(config)
        .filter((v) => v.soort === "PRODUCT_KEUZE")
        .map((v) => v.materialCategoryId);
      engine = { config, materiaalOpties: await getMateriaalOptiesVoorEngineVelden(toolId, ids) };
    }
  }

  return (
    <VoorbeeldClient
      toolId={toolId}
      bedrijfsnaam={company.naam}
      email={user.email}
      subscriptionTier={effectiveTier(company)}
      initieel={{
        products,
        branding,
        costSettings,
        toelichting: parseResultaatConfig(tool.resultaatConfig).toelichting,
        ctaTekst: parseResultaatConfig(tool.resultaatConfig).ctaTekst,
        vraagTelefoon: parseLeadFormConfig(tool.leadFormConfig).vraagTelefoon,
        werkgebied: isActief(werkgebied) ? werkgebied : null,
        weergave: parseWeergaveConfig(tool.weergaveConfig),
      }}
      engine={engine}
      startModus={modus === "uitproberen" ? "uitproberen" : "bewerken"}
    />
  );
}
