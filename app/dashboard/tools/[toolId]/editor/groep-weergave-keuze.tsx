"use client";

import { RadioGroup, RadioGroupItem } from "@/app/components/shadcn/radio-group";
import { cn } from "@/app/lib/cn";
import { GROEP_WEERGAVEN, GROEP_WEERGAVE_LABEL, GROEP_WEERGAVE_UITLEG, type GroepWeergave } from "@/app/lib/werkzaamheid";

// Per keuzegroep: hoe kiest je klant? Kaarten, een lijst of een dropdown. Het voorbeeld wisselt direct mee; de gekozen opties en
// de prijzen veranderen niet.
export function GroepWeergaveKeuze({
  waarde,
  onChange,
  aantalOpties,
  heeftFotos,
}: {
  // De weergave die je klant nu ziet (ook als er nog niets gekozen is).
  waarde: GroepWeergave;
  onChange: (w: GroepWeergave) => void;
  aantalOpties: number;
  heeftFotos: boolean;
}) {
  return (
    <fieldset className="mt-4 flex flex-col gap-2 border-t border-border pt-4" data-edit-field="groep-weergave">
      <legend className="mb-1 text-sm font-bold text-foreground">Weergave voor je klant</legend>
      <RadioGroup value={waarde} onValueChange={(w) => onChange(w as GroepWeergave)} aria-label="Weergave van de keuzes" className="grid-cols-3 gap-1 rounded-lg bg-muted p-1">
        {GROEP_WEERGAVEN.map((w) => (
          <label
            key={w}
            htmlFor={`groep-weergave-${w}`}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-sm font-semibold focus-within:ring-[3px] focus-within:ring-ring/50",
              waarde === w ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <RadioGroupItem id={`groep-weergave-${w}`} value={w} className="sr-only" />
            {GROEP_WEERGAVE_LABEL[w]}
          </label>
        ))}
      </RadioGroup>
      <p className="text-sm text-muted-foreground">{GROEP_WEERGAVE_UITLEG[waarde]}</p>
      {aantalOpties > 6 && waarde !== "dropdown" && <p className="text-sm text-muted-foreground">Veel opties? Kies Dropdown: dat neemt het minste ruimte in.</p>}
      {waarde === "cards" && !heeftFotos && <p className="text-sm text-muted-foreground">Kaarten zien er het best uit met foto&rsquo;s. Zonder foto&rsquo;s is een lijst of dropdown overzichtelijker.</p>}
    </fieldset>
  );
}
