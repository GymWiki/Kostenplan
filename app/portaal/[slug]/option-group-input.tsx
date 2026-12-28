"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/app/components/shadcn/radio-group";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { cn } from "@/app/lib/cn";
import type { GroepWeergave } from "@/app/lib/werkzaamheid";

// Eén keuzegroep voor de klant (bijv. Palen, Tussenbekleding), in drie weergaven op dezelfde gegevens: kaarten, een lijst met
// keuzerondjes of een keuzelijst. Alleen de weergave verschilt: de gekozen optie, de prijzen en de berekening zijn gelijk, en
// van weergave wisselen verliest de keuze niet (de keuze staat buiten dit onderdeel).
export type GroepOptie = {
  id: string;
  naam: string;
  // Al opgemaakt, bijv. "€ 85,00 / meter" (ook bij een bandbreedte).
  prijsTekst: string;
  foto?: string | null;
  // Kaart zonder foto: dit pictogram. Een attribuut per optie voor klikken-om-te-bewerken in de editor.
  icoon?: ReactNode;
  attrs?: Record<string, string>;
};

export function OptionGroupInput({
  id,
  label,
  mode,
  opties,
  waarde,
  onChange,
  ongeldig = false,
}: {
  id: string;
  label: string;
  mode: GroepWeergave;
  opties: GroepOptie[];
  waarde: string | undefined;
  onChange: (id: string) => void;
  // Verplichte keuze die nog ontbreekt: het veld krijgt een rode rand.
  ongeldig?: boolean;
}) {
  if (mode === "list") {
    return (
      <RadioGroup value={waarde ?? ""} onValueChange={onChange} aria-label={label} aria-invalid={ongeldig || undefined} className="gap-2">
        {opties.map((o) => {
          const aan = waarde === o.id;
          return (
            <label
              key={o.id}
              htmlFor={`${id}-${o.id}`}
              {...o.attrs}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border-2 px-3 py-2 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                aan ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10" : ongeldig ? "border-destructive/60 bg-card hover:bg-secondary" : "border-border bg-card hover:border-[var(--brand-primary)]/40 hover:bg-secondary"
              )}
            >
              <RadioGroupItem id={`${id}-${o.id}`} value={o.id} />
              <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{o.naam}</span>
              <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{o.prijsTekst}</span>
            </label>
          );
        })}
      </RadioGroup>
    );
  }

  if (mode === "dropdown") {
    return (
      <NativeSelect id={id} value={waarde ?? ""} onChange={(e) => onChange(e.target.value)} aria-invalid={ongeldig || undefined} className={cn("py-1", ongeldig && "border-destructive")}>
        <option value="">Kies {label.toLowerCase()}</option>
        {opties.map((o) => (
          <option key={o.id} value={o.id}>
            {o.naam} — {o.prijsTekst}
          </option>
        ))}
      </NativeSelect>
    );
  }

  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {opties.map((o) => {
        const aan = waarde === o.id;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            aria-pressed={aan}
            {...o.attrs}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-md border-2 p-2 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              aan ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10" : "border-border bg-card hover:border-[var(--brand-primary)]/40 hover:bg-secondary"
            )}
          >
            <div className="relative">
              {o.foto ? (
                // eslint-disable-next-line @next/next/no-img-element -- externe opslag-URL, geen lokaal bestand
                <img src={o.foto} alt="" width={64} height={64} className="h-16 w-16 rounded-md object-cover" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-md bg-[var(--brand-primary)]/10 text-foreground">{o.icoon}</span>
              )}
              {aan && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[var(--brand-primary-foreground)] ring-2 ring-card">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>
            <span className="text-xs font-medium text-foreground">{o.naam}</span>
            <span className="text-xs text-muted-foreground">{o.prijsTekst}</span>
          </button>
        );
      })}
    </div>
  );
}
