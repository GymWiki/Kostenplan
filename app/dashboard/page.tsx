import type { Metadata } from "next";
import { isEnabled } from "@/app/lib/testomgeving/feature-flags";
import Link from "next/link";
import { Wrench, Package, Users, ArrowRight } from "lucide-react";
import { requireActiveCompany, getDashboardStats } from "@/app/lib/dal";
import { prisma } from "@/app/lib/prisma";
import { leesVoortgang } from "@/app/lib/onboarding-voortgang";
import { bouwOnboardingStappen } from "@/app/lib/onboarding";
import { Card, CardContent } from "@/app/components/shadcn/card";
import { LinkButton } from "@/app/components/shadcn/link-button";
import { AanDeSlag, StartKeuzes } from "./onboarding-checklist";
import { laadVandaag } from "@/app/lib/vandaag";
import { VandaagMobiel } from "@/app/components/dashboard/vandaag-mobiel";
import { FactuurTellers } from "@/app/components/dashboard/factuur-tellers";
import { OfferteTips } from "@/app/components/dashboard/offerte-tips";
import { RecenteAanvragen } from "@/app/components/dashboard/recente-aanvragen";

export const metadata: Metadata = { title: "Overzicht" };

// De standaardkleur van Branding.primaireKleur: afwijkend = het uiterlijk is aangepast.
const STANDAARD_KLEUR = "#15803d";

export default async function DashboardPage() {
  const { company, user } = await requireActiveCompany();
  const voorbeeldFunctie = await isEnabled("voorbeeld-nieuwe-functie").catch(() => false);

  const { toolsCount, publishedTool, productsCount, leadsCount, nieuweLeadsCount, recenteLeads, heeftGepubliceerdeTool } =
    await getDashboardStats(company.id);

  // Zachte onboarding: de checklist vinkt af op echte data (zie app/lib/onboarding.ts); bestaande gebruikers zien niets nieuws.
  const [voortgang, uiterlijk] = await Promise.all([
    leesVoortgang(user.id),
    prisma.branding.findFirst({
      where: { tool: { companyId: company.id, deletedAt: null }, OR: [{ logoUrl: { not: null } }, { NOT: { primaireKleur: STANDAARD_KLEUR } }] },
      select: { id: true },
    }),
  ]);
  const onboardingStappen = bouwOnboardingStappen({
    heeftRekentool: toolsCount > 0,
    heeftOnderdeel: productsCount > 0,
    heeftUiterlijk: Boolean(uiterlijk),
    heeftUitgeprobeerd: voortgang.uitgeprobeerd,
    heeftGepubliceerdeTool,
    // `publishedTool` is in werkelijkheid de oudste rekentool (zie getDashboardStats).
    eersteToolHref: publishedTool ? `/dashboard/tools/${publishedTool.id}` : "/dashboard/tools",
  });
  const toonOnboarding = !voortgang.bestaand && !voortgang.checklistGesloten;
  const toonStartKeuzes = !voortgang.bestaand && toolsCount === 0;

  const vandaag = await laadVandaag(company.id).catch(() => null);

  return (
    <>
    {(toonStartKeuzes || toonOnboarding) && (
      <div className="mb-4 flex flex-col gap-4 md:mb-8">
        {toonStartKeuzes && <StartKeuzes />}
        {toonOnboarding && <AanDeSlag stappen={onboardingStappen} ingeklapt={voortgang.checklistIngeklapt} />}
      </div>
    )}
    {voorbeeldFunctie && (
      <p data-functie="voorbeeld-nieuwe-functie" className="rounded-lg border border-dashed border-border px-4 py-2 text-sm text-muted-foreground">
        Nieuwe functie (voorbeeld): dit blokje is alleen zichtbaar zolang de functie voor jouw account aan staat.
      </p>
    )}
    {vandaag && <VandaagMobiel data={vandaag} />}
    <div className="hidden flex-col gap-8 md:flex">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Welkom terug, {company.naam}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Dit is jouw Kostenplan-dashboard. Beheer je rekentool en deel hem met je klanten.
        </p>
      </div>

      {vandaag && <OfferteTips tips={vandaag.offerteTips} />}
      {vandaag && <FactuurTellers data={vandaag.facturen} />}

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
        <StatCard icon={Wrench} label="Rekentools" value={toolsCount} href="/dashboard/tools" />
        <StatCard icon={Package} label="Onderdelen (alle rekentools)" value={productsCount} href="/dashboard/tools" />
        <StatCard
          icon={Users}
          label="Aanvragen"
          value={leadsCount}
          href="/dashboard/leads"
          badge={nieuweLeadsCount > 0 ? `${nieuweLeadsCount} nieuw${nieuweLeadsCount > 1 ? "e" : ""}` : undefined}
        />
      </div>

      {/* UX-audit punt 5: op brede schermen liet dit vroeger een groot leeg
          vlak naast/onder deze ene kaart staan — de tweekoloms-grid hier
          gebruikt die breedte nu voor de recente-aanvragen-lijst hiernaast. */}
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <RecenteAanvragen
          aanvragen={recenteLeads}
          toonTool={toolsCount > 1}
          bekijkAlleHref="/dashboard/leads"
        />

        <Card className="border-primary/20 bg-gradient-to-br from-accent to-card">
          <CardContent className="flex h-full flex-col justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground">Mijn rekentools</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Elke rekentool heeft zijn eigen onderdelen, prijzen, huisstijl en publieke link — beheer ze
                allemaal op één plek.
              </p>
            </div>
            <LinkButton href="/dashboard/tools" className="shrink-0 self-start">
              Naar mijn rekentools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </CardContent>
        </Card>
      </div>
    </div>
    </>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  badge,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  href: string;
  // Bijv. "2 nieuwe" — trekt de aandacht naar iets dat net is binnengekomen
  // (nu alleen gebruikt voor nieuwe leads), zonder de kaart zelf anders op
  // te bouwen dan de andere statistiek-kaarten.
  badge?: string;
}) {
  return (
    <Link href={href} className="relative block">
      {badge && (
        <span className="animate-soft-pulse absolute -top-2 -right-2 z-10 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground shadow-sm">
          {badge}
        </span>
      )}
      <Card className="transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_16px_32px_-16px_rgba(15,23,42,0.22)]">
        <CardContent className="flex items-center gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            {/* Elk getal in Kostenplan is uiteindelijk een kostenindicatie —
                daarom hier bewust groter, met tabular-nums/tracking-tight
                (voorkomt "wiebelende" cijfers) i.p.v. dezelfde gewicht als de
                label eronder. */}
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
