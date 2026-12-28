import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import type { AutosaveStatus } from "./use-autosave";

// Statusindicator voor automatisch opslaan: "Opslaan…" / "Alles opgeslagen",
// en bij een fout een duidelijke melding met opnieuw-proberen.
export function OpslaanStatus({
  status,
  ongeldig,
  fout,
  onOpnieuw,
}: {
  status: AutosaveStatus;
  // Er staan nog ongeldige velden: er wordt niets opgeslagen tot die kloppen.
  ongeldig: boolean;
  fout: string | null;
  onOpnieuw: () => void;
}) {
  if (status === "fout") {
    return (
      // Vast bovenaan beeld: in de smalle werkbalk werd de melding afgekapt en lag de inloglink onder het voorbeeld.
      <div role="alert" className="fixed left-1/2 top-4 z-[60] flex w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 flex-wrap items-center gap-2 rounded-lg border border-destructive bg-card px-3 py-2 text-sm text-foreground shadow-lg">
        <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <span className="min-w-0 flex-1 font-medium">Opslaan is niet gelukt. {fout}</span>
        <Button type="button" size="sm" variant="outline" onClick={onOpnieuw}>
          Opnieuw proberen
        </Button>
        {/* In een nieuw tabblad, zodat wat je net hebt aangepast niet verloren gaat. */}
        {fout?.includes("log opnieuw in") && (
          <a href="/login" target="_blank" rel="noreferrer" className="text-sm font-medium underline">
            Opnieuw inloggen
          </a>
        )}
      </div>
    );
  }
  if (ongeldig) {
    return (
      <span role="status" className="flex items-center gap-1.5 text-sm font-medium text-warning">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        Nog niet opgeslagen: vul eerst de ontbrekende velden in
      </span>
    );
  }
  if (status === "opslaan" || status === "wijzigingen") {
    return (
      <span role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Opslaan…
      </span>
    );
  }
  return (
    <span role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Check className="h-4 w-4 text-primary" aria-hidden="true" />
      Alles opgeslagen
    </span>
  );
}
