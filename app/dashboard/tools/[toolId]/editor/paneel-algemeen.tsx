"use client";

import { useEffect, useState } from "react";
import { useAutosave, type AutosaveStatus } from "../producten/editor/use-autosave";
import { MapPin } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { Field } from "@/app/components/ui/field";

// Sectie "Algemeen": de naam van de rekentool en (als het bedrijf een werkgebied gebruikt) werkgebied en minimum kosten.
// Werkgebied en minimum hebben hun eigen formulier; dat opent hier, niet meer via het menu.
export function PaneelAlgemeen({
  naam,
  onHernoem,
  onStatus,
  heeftWerkgebied,
  onWerkgebied,
}: {
  naam: string;
  onHernoem: (naam: string) => Promise<string | null>;
  onStatus: (s: { status: AutosaveStatus; fout: string | null; ongeldig: boolean; opnieuw: () => void }) => void;
  heeftWerkgebied: boolean;
  onWerkgebied: () => void;
}) {
  const [tekst, setTekst] = useState(naam);
  const [fout, setFout] = useState<string | null>(null);
  // Een lege naam wordt niet opgeslagen: de laatste geldige naam blijft staan.
  const leeg = tekst.trim() === "";
  const autosave = useAutosave(
    tekst.trim(),
    async (n) => {
      const f = await onHernoem(n);
      setFout(f);
      // Een foutmelding bij het veld (bijv. naam bestaat al) is geen verbindingsfout: de laatst geldige naam blijft staan.
      return { ok: true };
    },
    { uitgeschakeld: leeg }
  );
  const { status, fout: opslagFout, opnieuw } = autosave;
  useEffect(() => {
    onStatus({ status, fout: opslagFout, ongeldig: leeg || fout !== null, opnieuw });
  }, [status, opslagFout, leeg, fout, opnieuw, onStatus]);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="sr-only">Algemeen</h2>
        <p className="text-sm text-muted-foreground">De naam van je rekentool{heeftWerkgebied ? ", je werkgebied en het minimumbedrag" : ""}.</p>
      </div>
      <div className="flex flex-col gap-3">
        <Field label="Naam van je rekentool" htmlFor="algemeen-naam" error={leeg ? "Vul een naam in. Tot dan blijft de vorige naam staan." : (fout ?? undefined)} hint="Zo heet hij in je overzicht en in de link.">
          <Input id="algemeen-naam" data-edit-field="naam" value={tekst} maxLength={80} onChange={(e) => { setTekst(e.target.value); setFout(null); }} aria-invalid={leeg || fout ? true : undefined} />
        </Field>
      </div>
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
