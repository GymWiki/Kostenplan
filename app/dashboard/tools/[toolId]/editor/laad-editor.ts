import { leesVoortgang, toonRondleiding } from "@/app/lib/onboarding-voortgang";
import { after } from "next/server";
import { canCreateTool, canPublishTool, requireActiveTool } from "@/app/lib/dal";
import { prisma } from "@/app/lib/prisma";
import { getEmbedOpties, getToolEmbedCode, getToolIframeCode, getToolUrl } from "@/app/lib/url";
import { parseWeergaveConfig } from "@/app/lib/weergave/config";
import { effectiveTier, PLAN_LIMITS } from "@/app/lib/subscription";
import { parseEmbedConfig, parseLeadFormConfig, parseResultaatConfig } from "@/app/lib/tools";
import { blobGeconfigureerd } from "@/app/lib/snapshot/opslag";
import type { EditorProps } from "./rekentool-editor";
import { parseWerkgebied } from "@/app/lib/werkgebied/schema";

const GELDIGE_PANELEN = ["uiterlijk", "resultaat", "aanvraag", "weergave", "website", "toevoegen", "aangepast", "account", "algemeen", "checklist", "prijzen"];
// ?sectie=… (algemeen, checklist, weergave, onderdelen, prijzen, uiterlijk) opent de editor op die sectie; zonder keuze opent het hoofdmenu (startPaneel "menu").
const SECTIE_NAAR_PANEEL: Record<string, string> = { algemeen: "algemeen", checklist: "checklist", weergave: "weergave", onderdelen: "start", prijzen: "prijzen", uiterlijk: "uiterlijk" };

// Alle gegevens voor de rekentool-editor van een ingelogde hovenier. (De gast-
// variant in /probeer heeft geen database en vult de editor zelf, uit de browser.)
export async function laadEditorProps(toolId: string, paneel: string | undefined, sectie?: string, modus?: string): Promise<EditorProps> {
  const { user, company, tool } = await requireActiveTool(toolId);
  const voortgang = await leesVoortgang(user.id);
  const tier = effectiveTier(company);

  const [products, branding, costSettings, andereTools, magNieuweTool, magPubliceren] = await Promise.all([
    prisma.product.findMany({
      where: { toolId },
      orderBy: { order: "asc" },
      take: 200,
      include: {
        materiaalCategorieen: { orderBy: { order: "asc" }, include: { materialen: { orderBy: { order: "asc" } } } },
        extraOpties: { orderBy: { order: "asc" } },
      },
    }),
    // find-then-create: een gewone paginaweergave schrijft niets.
    prisma.branding.findUnique({ where: { toolId } }).then((b) => b ?? prisma.branding.create({ data: { toolId } })),
    prisma.costSettings.findUnique({ where: { toolId } }).then((c) => c ?? prisma.costSettings.create({ data: { toolId } })),
    prisma.tool.findMany({
      where: { companyId: company.id, deletedAt: null, id: { not: toolId }, previewVerlooptOp: null },
      orderBy: { order: "asc" },
      take: 50,
      select: { id: true, naam: true, products: { orderBy: { order: "asc" }, select: { id: true, naam: true } } },
    }),
    canCreateTool(company.id, tier),
    canPublishTool(company.id, tier),
  ]);

  const resultaat = parseResultaatConfig(tool.resultaatConfig);
  const aanvraag = parseLeadFormConfig(tool.leadFormConfig);
  const embedConfig = parseEmbedConfig(tool.embedConfig);
  const magEmbedden = PLAN_LIMITS[tier].embedEnabled;
  // Alleen wat de hovenier zelf op zijn rekentool toont, komt ook in de
  // embedcode te staan (voor de contactkaart als de rekentool niet laadt).
  const contact = {
    naam: company.naam,
    telefoon: branding.toonTelefoonnummer ? branding.telefoonnummer : null,
    email: branding.toonEmail ? user.email : null,
    kleur: tier === "GRATIS" ? null : branding.primaireKleur,
    achtergrond: tier === "GRATIS" ? null : branding.achtergrondKleur,
  };
  const [toolUrl, embedCode, iframeCode, embedOpties] = await Promise.all([
    getToolUrl(company.slug, tool.slug),
    magEmbedden ? getToolEmbedCode(toolId, tool.naam, embedConfig, contact) : Promise.resolve(null),
    magEmbedden ? getToolIframeCode(toolId, tool.naam, embedConfig, contact) : Promise.resolve(null),
    magEmbedden ? getEmbedOpties(toolId, tool.naam, embedConfig, contact) : Promise.resolve(null),
  ]);

  // Liep een eerdere publicatie vast (bijv. opslag even onbereikbaar)? Dan
  // proberen we het nu stilletjes opnieuw, zonder dat de editor erop wacht.
  if (tool.snapshotVuil && blobGeconfigureerd()) {
    after(async () => {
      const { publiceerMetHerhaling } = await import("@/app/lib/snapshot/publiceer");
      await publiceerMetHerhaling(toolId);
    });
  }

  const paneelUitSectie = sectie ? SECTIE_NAAR_PANEEL[sectie] : undefined;
  const startPaneel =
    paneel && (GELDIGE_PANELEN.includes(paneel) || paneel.startsWith("werkzaamheid:")) ? paneel : (paneelUitSectie ?? "menu");

  return {
    toolId,
    toolNaam: tool.naam,
    toolStatus: tool.status,
    isAangepast: tool.activeCalculatorConfigId != null,
    products,
    branding,
    tier,
    email: user.email,
    resultaat: {
      arbeidZichtbaar: costSettings.arbeidZichtbaar,
      materiaalZichtbaar: costSettings.materiaalZichtbaar,
      transportZichtbaar: costSettings.transportZichtbaar,
      voorrijZichtbaar: costSettings.voorrijZichtbaar,
      toelichting: resultaat.toelichting ?? "",
      ctaTekst: resultaat.ctaTekst ?? "",
    },
    aanvraag: { vraagTelefoon: aanvraag.vraagTelefoon, bedankTekst: branding.bedankTekst },
    weergave: parseWeergaveConfig(tool.weergaveConfig),
    website: { toolUrl, embedCode, iframeCode, embedOpties, heeftContact: Boolean(contact.telefoon || contact.email), embedConfig, magEmbedden, magPubliceren, limiet: !PLAN_LIMITS[tier].publiceren ? null : PLAN_LIMITS[tier].maxActiveTools },
    anderen: andereTools.map((t) => ({ id: t.id, naam: t.naam, werkzaamheden: t.products })),
    magNieuweTool,
    werkgebied: { bedrijf: parseWerkgebied(company.werkgebied), tool: tool.werkgebied == null ? null : parseWerkgebied(tool.werkgebied) },
    startPaneel,
    publicatie: { actief: blobGeconfigureerd(), vuil: tool.snapshotVuil, fout: tool.snapshotFout },
    onboarding: { rondleiding: toonRondleiding(voortgang), hintsGesloten: voortgang.gesloten },
    startModus: modus === "uitproberen" ? "uitproberen" : "bewerken",
  };
}
