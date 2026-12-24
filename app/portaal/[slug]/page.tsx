import { isActief, resolveWerkgebied } from "@/app/lib/werkgebied/schema";
import type { Metadata } from "next";
import { parseLeadFormConfig, parseResultaatConfig } from "@/app/lib/tools";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getLegacyToolForCompanySlug, getMateriaalOptiesVoorEngineVelden } from "@/app/lib/dal";
import { resolveCostSettings } from "@/app/lib/tools";
import { effectiveTier } from "@/app/lib/subscription";
import { parseCalculatorConfig, publicCalculatorConfig, alleVeldenVanConfig } from "@/app/lib/calculator-engine";
import { parseWeergaveConfig } from "@/app/lib/weergave/config";
import { Calculator } from "./calculator";
import { EngineCalculator } from "./engine-calculator";

// Cached per request: generateMetadata() and the page component below are
// called separately by Next.js and would otherwise each hit Postgres for
// this same tenant — on one of the highest-traffic routes in the app (every
// visitor of every legacy pre-Levering-A link). cache() makes them share one
// fetch.
const getLegacyPortalData = cache(getLegacyToolForCompanySlug);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getLegacyPortalData(slug);
  if (!tool) return { title: "Rekentool" };
  if (tool.company.isTest) return { title: "Test", robots: { index: false, follow: false } };

  const title = `Rekentool ${tool.company.naam}`;
  const description = `Bereken direct een schatting van de kosten voor jouw project bij ${tool.company.naam}.`;
  // Deze legacy-route toont exact dezelfde tool als /t/[bedrijfsslug]/[toolslug]
  // (zie de comment bij getLegacyToolForCompanySlug in dal.ts). Zonder een
  // canonical naar die URL zouden er twee indexeerbare adressen voor dezelfde
  // content bestaan — de canonical wijst zoekmachines naar het echte adres,
  // zonder bestaande /portaal-iframes/links te breken (geen redirect).
  const canonical = `/t/${tool.company.slug}/${tool.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Kostenplan",
      locale: "nl_NL",
      type: "website",
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
  };
}

// Legacy-route van vóór Levering A (multi-tool) — bestaande klanten kunnen
// deze URL al op hun website of in een iframe hebben staan. Rendert bewust
// rechtstreeks (geen redirect naar /t/[bedrijfsslug]/[toolslug]) om
// bestaande embeds nooit te breken: zie getLegacyToolForCompanySlug in
// app/lib/dal.ts. Toont de eerste (laagste `order`) gepubliceerde tool van
// het bedrijf; heeft een bedrijf meerdere gepubliceerde tools, dan is dit
// een bewuste vereenvoudiging — nieuwe tools horen bij hun eigen
// /t/-adres, niet bij deze historische URL.
export default async function PortaalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const tool = await getLegacyPortalData(slug);
  if (!tool || !tool.costSettings) notFound();

  const effectieveCostSettings = resolveCostSettings(tool.costSettings, tool.company);

  // Levering B: zelfde dubbele pad als de canonieke /t/-route.
  if (tool.activeCalculatorConfig) {
    const config = publicCalculatorConfig(parseCalculatorConfig(tool.activeCalculatorConfig.config));
    const materialCategoryIds = alleVeldenVanConfig(config)
      .filter((veld) => veld.soort === "PRODUCT_KEUZE")
      .map((veld) => veld.materialCategoryId);
    const materiaalOpties = await getMateriaalOptiesVoorEngineVelden(tool.id, materialCategoryIds);
    return (
      <EngineCalculator
        toolId={tool.id}
        bedrijfsnaam={tool.company.naam}
        email={tool.branding?.toonEmail ? tool.company.creator.email : ""}
        subscriptionTier={effectiveTier(tool.company)}
        branding={tool.branding}
        config={config}
        btwPercentage={effectieveCostSettings.btwPercentage}
        materiaalOpties={materiaalOpties}
      />
    );
  }

  return (
    <Calculator
      toolId={tool.id}
      bedrijfsnaam={tool.company.naam}
      email={tool.branding?.toonEmail ? tool.company.creator.email : ""}
      subscriptionTier={effectiveTier(tool.company)}
      branding={tool.branding}
      costSettings={effectieveCostSettings}
      products={tool.products}
      toelichting={parseResultaatConfig(tool.resultaatConfig).toelichting}
      ctaTekst={parseResultaatConfig(tool.resultaatConfig).ctaTekst}
      weergave={parseWeergaveConfig(tool.weergaveConfig)}
      vraagTelefoon={parseLeadFormConfig(tool.leadFormConfig).vraagTelefoon}
      werkgebied={werkgebiedVoor(tool.company.werkgebied, tool.werkgebied)}
    />
  );
}

const werkgebiedVoor = (bedrijf: unknown, tool: unknown) => {
  const w = resolveWerkgebied(bedrijf, tool);
  return isActief(w) ? w : null;
};
