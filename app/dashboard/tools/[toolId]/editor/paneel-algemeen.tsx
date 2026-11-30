"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { Field } from "@/app/components/ui/field";

// Sectie "Algemeen": de naam van de rekentool en (als het bedrijf een werkgebied gebruikt) werkgebied en minimum kosten.
// Werkgebied en minimum hebben hun eigen formulier; dat opent hier, niet meer via het menu.
export function PaneelAlgemeen({
  naam,
  onHernoem,
  heeftWerkgebied,
  onWerkgebied,
}: {
  naam: string;
  onHernoem: (naam: string) => Promise<string | null>;
  heeftWerkgebied: boolean;
  onWerkgebied: () => void;
}) {
  const [tekst, setTekst] = useState(naam);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const gewijzigd = tekst.trim() !== naam && tekst.trim() !== "";
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-bold text-foreground">Algemeen</h2>
        <p className="text-sm text-muted-foreground">De naam van je rekentool{heeftWerkgebied ? ", je werkgebied en het minimumbedrag" : ""}.</p>
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBezig(true);
          setFout(await onHernoem(tekst.trim()));
          setBezig(false);
        }}
      >
        <Field label="Naam van je rekentool" htmlFor="algemeen-naam" error={fout ?? undefined} hint="Zo heet hij in je overzicht en in de link.">
          <Input id="algemeen-naam" data-edit-field="naam" value={tekst} maxLength={80} onChange={(e) => setTekst(e.target.value)} aria-invalid={fout ? true : undefined} />
        </Field>
        <Button type="submit" className="h-11 w-fit" disabled={!gewijzigd || bezig}>
          {bezig ? "Opslaan…" : "Naam opslaan"}
        </Button>
      </form>
      {heeftWerkgebied && (
        <section aria-labelledby="algemeen-werkgebied" className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
          <h3 id="algemeen-werkgebied" className="font-bold text-foreground">
            Werkgebied en minimum
          </h3>
          <p className="text-sm text-muted-foreground">Waar je werkt, wat je rekent voor een grotere afstand en vanaf welk bedrag je een opdracht aanneemt.</p>
          <Button type="button" variant="outline" className="h-11 w-fit" data-edit-field="werkgebied" onClick={onWerkgebied}>
            <MapPin className="h-4 w-4" aria-hidden="true" /> Werkgebied en minimum aanpassen
          </Button>
        </section>
      )}
    </div>
  );
}
