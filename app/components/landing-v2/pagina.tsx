import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { HomepageInhoud } from "@/app/components/landing-v2/homepage";
import { LandingSchema } from "@/app/components/landing/landing-schema";

// Pagina's die precies de inhoud van de homepage tonen, met een eigen kop (h1). De header behoudt de navigatie van de hele site.
// De schema's (Organization, FAQPage, ...) horen bij de zichtbare inhoud en staan daarom ook hier.
export function HomepagePagina({ h1 }: { h1: string }) {
  return (
    <MarketingShell>
      <LandingSchema />
      <HomepageInhoud h1={h1} />
    </MarketingShell>
  );
}
