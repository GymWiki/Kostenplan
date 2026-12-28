"use client";

import { ArrowDown, ArrowUp, Check, Circle, Lightbulb, MousePointerClick, X } from "lucide-react";
import { Switch } from "@/app/components/ui/switch";
import { cn } from "@/app/lib/cn";

export type StartWerkzaamheid = { id: string; naam: string; actief: boolean; heeftVoorbeeld: boolean };

// Zonder selectie: korte uitleg, de checklist en de lijst met werkzaamheden
// (met pijlknoppen: het toetsenbord- en touch-alternatief voor slepen).
export function PaneelStart({
  werkzaamheden,
  checklist,
  onKies,
  onVerplaats,
  onZichtbaar,
  onToevoegen,
  onChecklistKlik,
  toon = "alles",
  hintGesloten = true,
  onSluitHint,
}: {
  werkzaamheden: StartWerkzaamheid[];
  checklist: { id: string; label: string; klaar: boolean; paneel: string; optioneel?: boolean }[];
  onKies: (id: string) => void;
  onVerplaats: (id: string, richting: -1 | 1) => void;
  onZichtbaar: (id: string, aan: boolean) => void;
  onToevoegen: () => void;
  onChecklistKlik: (paneel: string) => void;
  // De checklist en de lijst met onderdelen staan in aparte secties van het paneel.
  toon?: "alles" | "checklist" | "onderdelen";
  // Zachte hint in de lege lijst; de gebruiker kan hem wegklikken (blijft weg, ook op een ander apparaat).
  hintGesloten?: boolean;
  onSluitHint?: () => void;
}) {
  // Optionele punten staan erbij als tip, maar tellen niet mee.
  const verplicht = checklist.filter((c) => !c.optioneel);
  const klaar = verplicht.filter((c) => c.klaar).length;
  return (
    <div className="flex flex-col gap-5">
      {toon !== "onderdelen" && (<>
      <div className="flex items-start gap-3 rounded-xl bg-accent p-4">
        <MousePointerClick className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h2 className="font-bold text-foreground">Klik op een onderdeel van je rekentool om het aan te passen</h2>
          <p className="mt-1 text-sm text-foreground">
            Wijzigingen worden automatisch opgeslagen. Staat je rekentool al op je website? Dan zijn wijzigingen meteen live.
          </p>
        </div>
      </div>

      <section aria-labelledby="checklist-titel">
        <h2 id="checklist-titel" className="mb-2 flex items-baseline justify-between text-sm font-bold text-foreground">
          Voor je live gaat
          <span className="font-normal text-muted-foreground">
            {klaar} van {verplicht.length}
          </span>
        </h2>
        <ul className="flex flex-col gap-1.5">
          {checklist.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onChecklistKlik(c.paneel)}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3 text-left text-sm font-medium text-foreground hover:bg-secondary"
              >
                {c.klaar ? (
                  <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className={cn("min-w-0 flex-1", c.klaar && "text-muted-foreground line-through")}>{c.label}</span>
                <span className="sr-only">{c.klaar ? "Klaar" : "Nog te doen"}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      </>)}

      {toon !== "checklist" && (
      <section aria-labelledby="wz-lijst-titel">
        <h2 id="wz-lijst-titel" className="mb-2 text-sm font-bold text-foreground">
          Je onderdelen
        </h2>
        {werkzaamheden.length === 0 ? (
          hintGesloten ? (
            <p className="text-sm text-muted-foreground">Nog geen onderdelen. Voeg je eerste toe, bijvoorbeeld bestrating of een schutting.</p>
          ) : (
            <div role="note" className="flex items-start gap-3 rounded-xl bg-accent p-3">
              <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-sm text-foreground">
                <strong>Voeg je eerste onderdeel toe.</strong> Kies bijvoorbeeld bestrating of een schutting en pas de prijs aan.
              </p>
              <button type="button" aria-label="Tip sluiten" onClick={onSluitHint} className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-secondary">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )
        ) : (
          <ul className="flex flex-col gap-1.5">
            {werkzaamheden.map((w, i) => (
              <li key={w.id} className="flex items-center gap-1 rounded-lg border border-border bg-card pl-3">
                <button
                  type="button"
                  onClick={() => onKies(w.id)}
                  className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm font-semibold text-foreground"
                >
                  <span className="flex min-w-0 flex-col items-start gap-0.5 py-1">
                    <span className={cn("max-w-full truncate", !w.actief && "text-muted-foreground")}>{w.naam || "Naamloos"}</span>
                    {(w.heeftVoorbeeld || !w.actief) && (
                      <span className="flex flex-wrap items-center gap-1.5">
                        {w.heeftVoorbeeld && <span className="rounded-full border border-example bg-example/20 px-2 py-0.5 text-xs font-semibold">voorbeeld</span>}
                        {!w.actief && <span className="text-xs font-normal text-muted-foreground">Verborgen voor klanten</span>}
                      </span>
                    )}
                  </span>
                </button>
                <Switch checked={w.actief} onChange={(e) => onZichtbaar(w.id, e.target.checked)} aria-label={`Zichtbaar voor klanten: ${w.naam}`} />
                <button
                  type="button"
                  aria-label={`${w.naam} omhoog`}
                  disabled={i === 0}
                  onClick={() => onVerplaats(w.id, -1)}
                  className="flex h-11 w-9 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-secondary disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`${w.naam} omlaag`}
                  disabled={i === werkzaamheden.length - 1}
                  onClick={() => onVerplaats(w.id, 1)}
                  className="flex h-11 w-9 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-secondary disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={onToevoegen}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-input px-4 text-sm font-semibold text-foreground hover:bg-secondary"
        >
          + Onderdeel toevoegen
        </button>
      </section>
      )}
    </div>
  );
}