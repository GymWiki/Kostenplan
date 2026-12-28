"use client";

import { startTransition, useActionState, useState } from "react";
import { startInrichtingAction, type InrichtFormState } from "@/app/lib/actions/inrichten";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { Field } from "@/app/components/ui/field";

// Het bestand en een korte vragenlijst. Alle controles gebeuren nogmaals op de server; hier staan alleen de meldingen bij het veld.
export function InrichtFormulier({ pro }: { pro: boolean }) {
  const [state, actie, bezig] = useActionState<InrichtFormState, FormData>(startInrichtingAction, null);
  const [prijsBasis, setPrijsBasis] = useState("VERKOOP");
  const f = state?.fouten ?? {};
  // Geen action={...} op het formulier: React zou het na elke poging leegmaken (ook het gekozen bestand).
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => actie(data));
      }}
      className="flex flex-col gap-5"
      noValidate
    >
      {state?.error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{state.error}</p>}

      <Field label="Je prijslijst" htmlFor="inr-bestand" hint="Excel (.xlsx) of CSV, maximaal 5 MB. Met een kopregel en per rij een onderdeel of materiaal met een prijs." error={f.bestand}>
        <Input id="inr-bestand" name="bestand" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-invalid={f.bestand ? true : undefined} />
      </Field>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-bold text-foreground">Een paar vragen over je tarieven</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Uurtarief (€)" htmlFor="inr-uurtarief" error={f.uurtarief} hint="Wat je een klant per uur rekent.">
            <Input id="inr-uurtarief" name="uurtarief" inputMode="decimal" defaultValue="55" aria-invalid={f.uurtarief ? true : undefined} />
          </Field>
          <Field label="Voorrijkosten (€)" htmlFor="inr-voorrij" error={f.voorrijkosten} hint="0 mag ook.">
            <Input id="inr-voorrij" name="voorrijkosten" inputMode="decimal" defaultValue="35" aria-invalid={f.voorrijkosten ? true : undefined} />
          </Field>
          <Field label="Minimumbedrag voor een opdracht (€)" htmlFor="inr-minimum" error={f.minimumkosten} hint="Leeg laten als je geen minimum hebt.">
            <Input id="inr-minimum" name="minimumkosten" inputMode="decimal" aria-invalid={f.minimumkosten ? true : undefined} />
          </Field>
          <Field label="Btw" htmlFor="inr-btw" error={f.btw}>
            <NativeSelect id="inr-btw" name="btw" defaultValue="21">
              <option value="21">21%</option>
              <option value="9">9%</option>
              <option value="0">0%</option>
            </NativeSelect>
          </Field>
        </div>
        <Field label="Werkgebied" htmlFor="inr-werkgebied" hint="Bijvoorbeeld: Zwolle en 30 km eromheen.">
          <Input id="inr-werkgebied" name="werkgebied" maxLength={200} />
        </Field>
        <Field label="De prijzen in je bestand zijn" htmlFor="inr-basis" hint="Standaard gaan we ervan uit dat het de prijzen zijn die je klant betaalt.">
          <NativeSelect id="inr-basis" name="prijsBasis" value={prijsBasis} onChange={(e) => setPrijsBasis(e.target.value)}>
            <option value="VERKOOP">Wat mijn klant betaalt</option>
            <option value="INKOOP">Mijn inkoopprijzen, met opslag</option>
          </NativeSelect>
        </Field>
        {prijsBasis === "INKOOP" && (
          <Field label="Opslag (%)" htmlFor="inr-marge" error={f.marge} hint="Dit percentage komt bovenop elke prijs in je bestand.">
            <Input id="inr-marge" name="marge" inputMode="decimal" aria-invalid={f.marge ? true : undefined} />
          </Field>
        )}
      </fieldset>

      {!pro && (
        <fieldset className="flex flex-col gap-4 rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-bold text-foreground">Over je bedrijf</legend>
          <p className="text-sm text-muted-foreground">Vul je KvK-nummer of de website van je bedrijf in (één is genoeg).</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="KvK-nummer" htmlFor="inr-kvk" error={f.kvk}>
              <Input id="inr-kvk" name="kvkNummer" inputMode="numeric" maxLength={12} aria-invalid={f.kvk ? true : undefined} />
            </Field>
            <Field label="Website" htmlFor="inr-website" error={f.website}>
              <Input id="inr-website" name="websiteUrl" inputMode="url" placeholder="www.jouwbedrijf.nl" aria-invalid={f.website ? true : undefined} />
            </Field>
          </div>
        </fieldset>
      )}

      <Button type="submit" className="h-11 w-fit" disabled={bezig}>{bezig ? "Versturen…" : "Prijslijst versturen"}</Button>
    </form>
  );
}
