import { getToolCostSettings, requireActiveTool } from "@/app/lib/dal";
import { ToolChrome } from "./tool-chrome";
import { TarievenProvider } from "./tarieven-context";
import { PreviewScherm } from "./preview-scherm";
import { prisma } from "@/app/lib/prisma";
import { effectiveTier } from "@/app/lib/subscription";
import { isPreviewBeperkt, previewStatus } from "@/app/lib/preview";

// Verifieert vooraf, één keer voor alle geneste tool-pagina's, dat de tool
// echt bij het actieve bedrijf hoort — zie requireActiveTool in app/lib/dal.ts.
// De tarieven worden gedeeld met de editor via TarievenProvider.
export default async function ToolLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ toolId: string }>;
}) {
  const { toolId } = await params;
  const { company, tool } = await requireActiveTool(toolId);
  const tier = effectiveTier(company);
  // Met Pro vervalt de beperking van een voorbeeld meteen; de datum wordt dan ook gewist (de database laat dit bij Pro toe).
  if (tool.previewVerlooptOp && tier === "PRO") await prisma.tool.update({ where: { id: toolId }, data: { previewVerlooptOp: null } });
  // Een voorbeeld toont alleen het voorbeeldscherm, nooit de editor of een onderliggende pagina.
  const preview = previewStatus(tool.previewVerlooptOp, tier);
  if (isPreviewBeperkt(preview)) return <PreviewScherm toolId={toolId} naam={tool.naam} status={preview} />;
  const costSettings = await getToolCostSettings(toolId, company);

  return (
    <TarievenProvider toolId={toolId} costSettings={costSettings}>
      <ToolChrome>{children}</ToolChrome>
    </TarievenProvider>
  );
}
