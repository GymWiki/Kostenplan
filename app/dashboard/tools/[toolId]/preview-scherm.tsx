import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/app/components/shadcn/badge";
import { LinkButton } from "@/app/components/shadcn/link-button";
import { previewTekst, type PreviewStatus } from "@/app/lib/preview";

// Wat een gratis account ziet van een rekentool die ons team heeft ingericht: bekijken en uitproberen, tot de datum verstreken is.
// Live zetten, insluiten, delen en aanpassen kan alleen met Pro; hier staat dus geen enkele knop daarvoor.
export function PreviewScherm({ toolId, naam, status }: { toolId: string; naam: string; status: PreviewStatus }) {
  const verlopen = status.soort === "verlopen";
  return (
    <div data-preview-scherm className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/dashboard/tools" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-foreground hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Rekentools
        </Link>
        <h1 className="min-w-0 truncate text-xl font-bold text-foreground">{naam}</h1>
        <Badge variant="warning">{previewTekst(status)}</Badge>
        <LinkButton href="/dashboard/abonnement" className="ml-auto h-11">Upgrade naar Pro</LinkButton>
      </div>
      <p role="status" className="rounded-lg bg-accent px-4 py-3 text-sm text-foreground">
        {verlopen
          ? "Dit voorbeeld is verlopen. Met Pro krijg je je rekentool meteen terug, en kun je hem aanpassen, live zetten en op je website zetten."
          : "Ons team heeft deze rekentool voor je ingericht. Probeer hem uit zoals je klant hem ziet (er wordt geen aanvraag verstuurd). Aanpassen, live zetten en op je website zetten kan met Pro, dan is alles meteen actief."}
      </p>
      {!verlopen && <iframe title={`Voorbeeld van ${naam}`} src={`/voorbeeld/${toolId}?modus=uitproberen`} className="h-[75dvh] min-h-[32rem] w-full rounded-xl border border-border bg-white" />}
    </div>
  );
}
