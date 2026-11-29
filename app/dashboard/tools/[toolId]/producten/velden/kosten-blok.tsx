"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Button } from "@/app/components/shadcn/button";
import { DecimalInput } from "@/app/components/shadcn/input";
import { Label } from "@/app/components/shadcn/label";
import {
  updateMaterialOptionAction,
  type MaterialOptionFormState,
} from "@/app/lib/actions/material-options";
import { formatAantal, formatEenheid, formatEuro } from "@/app/lib/pricing/format";
import type { KostenOpbouw } from "@/app/lib/werkzaamheid-kosten";
import { cn } from "@/app/lib/cn";
import type { MaterialOption } from "@/app/generated/prisma/client";
import { Checkbox } from "@/app/components/ui/checkbox";

// Switch "wijkt af voor dit product" + invoerveld + contextregel — hetzelfde
// toggle+override+context-patroon als AccountDefaultField op de
// Prijzen-pagina (app/dashboard/tools/[toolId]/prijzen/cost-settings-form.tsx):
// de standaardwaarde staat inline bij de toggle, het invoerveld blijft altijd
// zichtbaar (alleen gedimd als de override uitstaat, i.p.v. helemaal
// verdwijnen) zodat je ziet wat er verandert zodra je 'm aanzet, en een vaste
// contextregel legt uit wat de toggle op dit moment betekent. Gedeeld door de
// arbeid/transport/voorrij-blokken hieronder — elk product krijgt altijd deze
// keuze, geen aparte accountinstelling die dat toestaat/blokkeert.
// `waarde` is de EFFECTIEVE waarde (override, of anders de company-waarde)
// en blijft ook bij het omschakelen van de switch in sync, zodat een live
// voorbeeld ernaast altijd het juiste bedrag laat zien.
export function OverrideVeld({
  titel,
  name,
  companyWaarde,
  companyWaardeTekst,
  defaultOverrideValue,
  instellingenHref,
  waarde,
  onWaardeChange,
  onWijktAfChange,
  error,
  children,
}: {
  titel: string;
  name: string;
  companyWaarde: number;
  companyWaardeTekst: string;
  defaultOverrideValue: number | null;
  instellingenHref: string;
  waarde: string;
  onWaardeChange: (waarde: string) => void;
  // Voor aanroepers zonder native <form>-submit (de wizard bouwt FormData
  // programmatisch) — die moeten zelf weten of de override aan- of uitstaat
  // om 'm wel/niet mee te sturen. Het bewerkscherm heeft dit niet nodig: een
  // uitgeschakelde override stuurt zichzelf al leeg mee via het hidden veld
  // hieronder.
  onWijktAfChange?: (wijktAf: boolean) => void;
  error?: string;
  children?: React.ReactNode;
}) {
  const [wijktAf, setWijktAf] = useState(defaultOverrideValue != null);
  const standaardTekst = `${formatEuro(companyWaarde)} ${companyWaardeTekst}`;

  function toggle(nieuw: boolean) {
    setWijktAf(nieuw);
    onWijktAfChange?.(nieuw);
    if (!nieuw) onWaardeChange(String(companyWaarde));
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground">
        <Checkbox
          
          checked={wijktAf}
          onChange={(e) => toggle(e.target.checked)}
          className="h-4 w-4"
        />
        {titel} wijkt af voor dit onderdeel
        <span className="font-normal text-muted-foreground">(standaard {standaardTekst})</span>
      </label>
      <div className={cn("relative", !wijktAf && "opacity-50")}>
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          €
        </span>
        <DecimalInput
          aria-label="Bedrag"
          name={wijktAf ? name : undefined}
          value={waarde}
          onChange={(e) => onWaardeChange(e.target.value)}
          className="pl-7"
        />
      </div>
      {!wijktAf && <input type="hidden" name={name} value="" />}
      <p className="text-xs text-muted-foreground">
        {wijktAf ? (
          <>Dit onderdeel gebruikt vanaf nu een eigen bedrag in plaats van de standaard van {standaardTekst}.</>
        ) : (
          <>
            Volgt de standaardinstelling — vink aan voor een eigen bedrag voor dit product. Standaard
            in te stellen bij{" "}
            <Link href={instellingenHref} className="underline hover:text-foreground">
              Kosteninstellingen
            </Link>
            .
          </>
        )}
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {children}
    </div>
  );
}

type PrimaireCategorie = { id: string; materialen: MaterialOption[] } | undefined;

// Blok 1 (materiaalkosten): een kwartier-editor voor het meest voorkomende
// geval — één materiaalcategorie met precies één (vaste-prijs) optie. Heeft
// het product meerdere categorieën of keuzes, dan is er niets eenduidigs om
// hier in te vullen; dan verwijst dit blok naar de materialen-sectie
// verderop, waar per materiaal een eigen prijs staat.
export function MateriaalkostenVeld({
  eenheid,
  primaireCategorie,
  prijs,
  onPrijsChange,
}: {
  eenheid: string;
  primaireCategorie: PrimaireCategorie;
  prijs: string;
  onPrijsChange: (waarde: string) => void;
}) {
  if (!primaireCategorie || primaireCategorie.materialen.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
        Voeg hieronder bij Materialen een materiaal toe om een prijs in te stellen.
      </p>
    );
  }

  if (primaireCategorie.materialen.length > 1 || primaireCategorie.materialen[0].prijsType !== "VAST") {
    return (
      <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
        Je hebt meerdere materiaalkeuzes ingesteld — pas de prijzen per materiaal aan bij Materialen
        hieronder.
      </p>
    );
  }

  return (
    <MateriaalPrijsForm
      optie={primaireCategorie.materialen[0]}
      eenheid={eenheid}
      prijs={prijs}
      onPrijsChange={onPrijsChange}
    />
  );
}

function MateriaalPrijsForm({
  optie,
  eenheid,
  prijs,
  onPrijsChange,
}: {
  optie: MaterialOption;
  eenheid: string;
  prijs: string;
  onPrijsChange: (waarde: string) => void;
}) {
  const action = updateMaterialOptionAction.bind(null, optie.id);
  const [state, formAction, pending] = useActionState<MaterialOptionFormState, FormData>(action, null);

  return (
    <form action={formAction} className="flex flex-col gap-1.5">
      <Label htmlFor="materiaalkosten-prijs">Wat vraag je per {formatEenheid(eenheid)}?</Label>
      <input type="hidden" name="naam" value={optie.naam} />
      <input type="hidden" name="prijsType" value="VAST" />
      <input type="hidden" name="stapgrootte" value={optie.stapgrootte ?? ""} />
      <input type="hidden" name="productiviteitOverride" value={optie.productiviteitOverride ?? ""} />
      <input type="hidden" name="actief" value={String(optie.actief)} />
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            €
          </span>
          <DecimalInput
            id="materiaalkosten-prijs"
            name="prijs"
            value={prijs}
            onChange={(e) => onPrijsChange(e.target.value)}
            className="pl-7"
          />
        </div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "…" : "Opslaan"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Dit is wat je de klant rekent voor het materiaal — inclusief jouw marge, geen apart
        opslagpercentage.
      </p>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}

// De permanente, doorlopend bijgewerkte uitsplitsing — het belangrijkste
// onderdeel van deze kostenopbouw: hier controleert de vakman of het klopt.
// Gedeeld door het bewerkscherm en de wizard. Rekent niets zelf: de opbouw komt uit de
// rekenkern (berekenKostenOpbouw), dezelfde berekening als de klant-rekentool.
export function KostenUitsplitsing({
  naam,
  eenheid,
  opbouw,
}: {
  naam: string;
  eenheid: string;
  opbouw: KostenOpbouw;
}) {
  const hoeveelheid = opbouw.hoeveelheid;
  const prijsPerEenheid = hoeveelheid > 0 ? opbouw.totaal / hoeveelheid : 0;

  const regels: { label: string; omschrijving: string; bedrag: number }[] = [];
  for (const m of opbouw.materiaalRegels) {
    regels.push({
      label: opbouw.materiaalRegels.length > 1 ? `Materiaal — ${m.categorie}` : "Materiaal",
      omschrijving: `${formatAantal(m.aantal)} ${formatEenheid(eenheid)} × ${formatEuro(m.prijsPerEenheid)}`,
      bedrag: m.bedrag,
    });
  }
  for (const e of opbouw.extraRegels) regels.push({ label: e.omschrijving, omschrijving: "", bedrag: e.bedrag });
  if (opbouw.arbeid > 0) regels.push({ label: "Arbeid", omschrijving: "", bedrag: opbouw.arbeid });
  if (opbouw.transport > 0) regels.push({ label: "Transport", omschrijving: "", bedrag: opbouw.transport });
  if (opbouw.voorrijkosten > 0) regels.push({ label: "Voorrijkosten", omschrijving: "", bedrag: opbouw.voorrijkosten });

  return (
    <div className="flex flex-col gap-3 rounded-md border border-dashed border-primary/40 bg-primary/5 p-4">
      <p className="text-sm font-medium text-foreground">
        {naam || "Dit onderdeel"} van {formatAantal(hoeveelheid)} {formatEenheid(eenheid)}
      </p>
      <div className="flex flex-col gap-1 text-sm tabular-nums">
        {regels.map((regel, index) => (
          <div key={`${regel.label}-${index}`} className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">
              {regel.label}
              {regel.omschrijving && <span className="ml-1.5 text-xs">({regel.omschrijving})</span>}
            </span>
            <span className="font-medium text-foreground">{formatEuro(regel.bedrag)}</span>
          </div>
        ))}
        <div className="my-1 border-t border-border" />
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-foreground">Totaal</span>
          <span className="font-semibold text-foreground">{formatEuro(opbouw.totaal)}</span>
        </div>
      </div>
      {opbouw.waarschuwingen.length > 0 && (
        <ul className="flex flex-col gap-1 text-xs text-warning">
          {opbouw.waarschuwingen.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <p className="text-sm text-foreground">
        Dat komt neer op <span className="font-semibold">{formatEuro(prijsPerEenheid)}</span> per {formatEenheid(eenheid)}.
        Klopt dat ongeveer met wat je normaal rekent?
      </p>
    </div>
  );
}
