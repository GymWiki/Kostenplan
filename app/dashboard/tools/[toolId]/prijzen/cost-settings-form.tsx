"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { BevestigDialoog } from "@/app/components/ui/bevestig-dialoog";
import { EenheidWisselUitleg } from "@/app/components/dashboard/eenheid-wissel-uitleg";
import { previewRekenEenheidAction, wijzigRekenEenheidAction, type RekenEenheidSamenvatting } from "@/app/lib/actions/werktempo";
import {
  updateCostSettingsAction,
  type CostSettingsFormState,
} from "@/app/lib/actions/cost-settings";
import { Button } from "@/app/components/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/app/components/shadcn/card";
import { DecimalInput } from "@/app/components/shadcn/input";
import { Label } from "@/app/components/shadcn/label";
import { NativeSelect as Select } from "@/app/components/shadcn/native-select";
import { Switch } from "@/app/components/ui/switch";
import { HelpTip } from "@/app/components/ui/help-tip";
import { cn } from "@/app/lib/cn";
import { Eye } from "lucide-react";
import { arbeidEenheidMeervoud } from "@/app/lib/arbeid";
import { formatCurrency } from "@/app/lib/format";
import type { HelpContentKey } from "@/app/lib/helpContent";
import type { AccountDefaults } from "@/app/lib/tools";
import type { ArbeidStapEenheid, BandbreedteModus, CostSettings } from "@/app/generated/prisma/client";

// Aantal producten dat een eigen override heeft voor een kostenpost — laat
// vooraf zien hoeveel producten een wijziging hier raakt (die zónder eigen
// override) vóórdat de vakman opslaat.
export type ProductCounts = {
  totaal: number;
  arbeidOverrides: number;
  transportOverrides: number;
  voorrijOverrides: number;
};

export function CostSettingsForm({
  toolId,
  costSettings,
  accountDefaults,
  productCounts,
}: {
  toolId: string;
  costSettings: CostSettings;
  accountDefaults: AccountDefaults;
  productCounts: ProductCounts;
}) {
  const [state, formAction, pending] = useActionState<
    CostSettingsFormState,
    FormData
  >(updateCostSettingsAction.bind(null, toolId), null);

  const router = useRouter();
  // De eenheid wisselen gaat met een bevestigingsdialog: het werktempo van de onderdelen wordt omgerekend, de prijs blijft gelijk.
  const [wissel, setWissel] = useState<{ naar: ArbeidStapEenheid; tools: RekenEenheidSamenvatting[] } | null>(null);
  const [wisselBezig, setWisselBezig] = useState(false);
  const [wisselFout, setWisselFout] = useState<string | null>(null);
  async function kiesEenheid(naar: ArbeidStapEenheid) {
    if (naar === costSettings.arbeidStapEenheid) return;
    const r = await previewRekenEenheidAction(toolId, naar);
    if (!r.ok) {
      setWisselFout(r.error);
      return;
    }
    setWisselFout(null);
    setWissel({ naar, tools: r.tools });
  }
  async function bevestigEenheid() {
    if (!wissel) return;
    setWisselBezig(true);
    const r = await wijzigRekenEenheidAction(toolId, wissel.naar).catch(() => ({ ok: false as const, error: "Wijzigen is niet gelukt. Controleer je verbinding en probeer het opnieuw." }));
    setWisselBezig(false);
    if (!r.ok) {
      setWisselFout(r.error);
      return;
    }
    setWissel(null);
    router.refresh();
  }

  const [arbeidOn, setArbeidOn] = useState(costSettings.arbeidEnabled);
  const [arbeidStapEenheid, setArbeidStapEenheid] = useState<ArbeidStapEenheid>(
    costSettings.arbeidStapEenheid
  );
  const [transportOn, setTransportOn] = useState(costSettings.transportEnabled);
  const [voorrijOn, setVoorrijOn] = useState(costSettings.voorrijEnabled);
  const [materiaalOn, setMateriaalOn] = useState(costSettings.materiaalEnabled);
  const [bandbreedteModus, setBandbreedteModus] = useState<BandbreedteModus>(
    costSettings.bandbreedteModus
  );

  const fieldErrors = state?.fieldErrors;
  const geraaktDoorArbeid = productCounts.totaal - productCounts.arbeidOverrides;
  const geraaktDoorTransport = productCounts.totaal - productCounts.transportOverrides;
  const geraaktDoorVoorrij = productCounts.totaal - productCounts.voorrijOverrides;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive" aria-live="polite">
          {state.error}
          {fieldErrors && Object.keys(fieldErrors).length > 0 && (
            <> Controleer de gemarkeerde velden hieronder.</>
          )}
        </p>
      )}
      {state?.success && (
        <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground" aria-live="polite">
          Prijsinstellingen opgeslagen.
        </p>
      )}

      <CostTypeCard
        title="Arbeidskosten"
        description="De standaardtarieven voor arbeidstijd van je onderdelen in deze rekentool."
        enabled={arbeidOn}
        onToggle={setArbeidOn}
        toggleName="arbeidEnabled"
        visibleName="arbeidZichtbaar"
        visibleDefault={costSettings.arbeidZichtbaar}
      >
        <Field
          label="Reken in"
          htmlFor="arbeidStapEenheid"
          error={fieldErrors?.arbeidStapEenheid}
          help="kosteninstellingen.rekenEenheid"
        >
          <Select
            id="arbeidStapEenheid"
            name="arbeidStapEenheid"
            value={arbeidStapEenheid}
            onChange={(e) => void kiesEenheid(e.target.value as ArbeidStapEenheid)}
          >
            <option value="UUR">Uren</option>
            <option value="DAGDEEL">Dagdelen</option>
            <option value="DAG">Dagen</option>
          </Select>
        </Field>
        <p className="text-xs text-muted-foreground">
          Nieuwe onderdelen gebruiken standaard dit tarief en rekenen hun werktempo in de gekozen eenheid; een onderdeel kan daar zelf van afwijken. Wat een dagdeel en een dag in uren zijn, stel je in bij Profiel → Tarieven ({accountDefaults.urenPerDagdeel} en {accountDefaults.urenPerDag} uur).
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <AccountDefaultField
            label="Tarief per uur"
            htmlFor="arbeidTariefUur"
            valueName="arbeidTariefUur"
            useAccountName="gebruiktAccountArbeidTarief"
            useAccountDefault={costSettings.gebruiktAccountArbeidTarief}
            accountValue={accountDefaults.standaardArbeidTariefUur}
            defaultValue={costSettings.arbeidTariefUur}
            suffix="/ uur"
            error={fieldErrors?.arbeidTariefUur}
          />
          <Field
            label="Tarief per dagdeel"
            htmlFor="arbeidTariefDagdeel"
            error={fieldErrors?.arbeidTariefDagdeel}
          >
            <CurrencyInput
              id="arbeidTariefDagdeel"
              name="arbeidTariefDagdeel"
              defaultValue={costSettings.arbeidTariefDagdeel}
              suffix="/ dagdeel"
            />
          </Field>
          <Field label="Tarief per dag" htmlFor="arbeidTariefDag" error={fieldErrors?.arbeidTariefDag}>
            <CurrencyInput
              id="arbeidTariefDag"
              name="arbeidTariefDag"
              defaultValue={costSettings.arbeidTariefDag}
              suffix="/ dag"
            />
          </Field>
        </div>
        <label className="flex items-start gap-2 border-t border-border pt-4 text-sm text-foreground">
          <input
            type="checkbox"
            name="arbeidAfronden"
            defaultChecked={costSettings.arbeidAfronden}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-input accent-primary"
          />
          <span>
            Arbeidstijd afronden op hele {arbeidEenheidMeervoud(arbeidStapEenheid)}
            <span className="block font-normal text-muted-foreground">
              Standaard reken je continu door (bijv. 1,2 {arbeidEenheidMeervoud(arbeidStapEenheid)}
              ). Zet dit aan om per onderdeel altijd naar boven af te ronden op hele{" "}
              {arbeidEenheidMeervoud(arbeidStapEenheid)}.
            </span>
          </span>
        </label>
        <p className="border-t border-border pt-4 text-xs text-muted-foreground">
          Geldt voor {geraaktDoorArbeid} van de {productCounts.totaal} onderdelen — de rest heeft een
          eigen arbeidstarief.
        </p>
      </CostTypeCard>

      <CostTypeCard
        title="Transportkosten"
        description="Standaardbedrag voor het vervoeren van materiaal naar de klant."
        enabled={transportOn}
        onToggle={setTransportOn}
        toggleName="transportEnabled"
        visibleName="transportZichtbaar"
        visibleDefault={costSettings.transportZichtbaar}
      >
        <FieldRow>
          <Field label="Transportkosten" htmlFor="transportTarief" error={fieldErrors?.transportTarief}>
            <CurrencyInput
              id="transportTarief"
              name="transportTarief"
              defaultValue={costSettings.transportTarief}
            />
          </Field>
        </FieldRow>
        <p className="text-xs text-muted-foreground">
          Wijkt het bij een onderdeel af (bijv. zware stenen die apart vervoerd moeten worden)?
          Stel dat per onderdeel in bij het bewerken ervan.
        </p>
        <p className="border-t border-border pt-4 text-xs text-muted-foreground">
          Geldt voor {geraaktDoorTransport} van de {productCounts.totaal} onderdelen — de rest heeft
          een eigen transportbedrag.
        </p>
      </CostTypeCard>

      <CostTypeCard
        title="Voorrijkosten"
        description="Standaardbedrag dat je in rekening brengt om bij de klant langs te komen."
        enabled={voorrijOn}
        onToggle={setVoorrijOn}
        toggleName="voorrijEnabled"
        visibleName="voorrijZichtbaar"
        visibleDefault={costSettings.voorrijZichtbaar}
      >
        <FieldRow>
          <AccountDefaultField
            label="Voorrijkosten"
            htmlFor="voorrijTarief"
            valueName="voorrijTarief"
            useAccountName="gebruiktAccountVoorrijTarief"
            useAccountDefault={costSettings.gebruiktAccountVoorrijTarief}
            accountValue={accountDefaults.standaardVoorrijTarief}
            defaultValue={costSettings.voorrijTarief}
            error={fieldErrors?.voorrijTarief}
          />
        </FieldRow>
        <p className="text-xs text-muted-foreground">
          Wijkt het bij een onderdeel af? Stel dat per onderdeel in bij het bewerken ervan.
        </p>
        <p className="border-t border-border pt-4 text-xs text-muted-foreground">
          Geldt voor {geraaktDoorVoorrij} van de {productCounts.totaal} onderdelen — de rest heeft
          een eigen voorrijbedrag.
        </p>
      </CostTypeCard>

      <CostTypeCard
        title="Materiaalkosten"
        description="Kosten van de materialen die je bij een onderdeel instelt."
        enabled={materiaalOn}
        onToggle={setMateriaalOn}
        toggleName="materiaalEnabled"
        visibleName="materiaalZichtbaar"
        visibleDefault={costSettings.materiaalZichtbaar}
      >
        <p className="rounded-md border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
          De prijs per materiaal stel je in bij het onderdeel zelf — dat is al de volledige prijs die
          je de klant rekent, inclusief jouw marge. Geen apart opslagpercentage meer hier.
        </p>
      </CostTypeCard>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Prijsbandbreedte
            <HelpTip contentKey="kosteninstellingen.bandbreedteModus" />
          </CardTitle>
          <CardDescription>
            Geef een indicatieve bandbreedte in plaats van één vast bedrag. De drie standen
            sluiten elkaar uit.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FieldRow>
            <Field
              label="Modus"
              htmlFor="bandbreedteModus"
              error={fieldErrors?.bandbreedteModus}
            >
              <Select
                id="bandbreedteModus"
                name="bandbreedteModus"
                value={bandbreedteModus}
                onChange={(e) => setBandbreedteModus(e.target.value as BandbreedteModus)}
              >
                <option value="GEEN">Geen bandbreedte — één vast bedrag</option>
                <option value="PER_PRODUCT">Per onderdeel — optellen van min/max-prijzen</option>
                <option value="TOTAAL">Over het totaal — marge op het eindtotaal</option>
              </Select>
            </Field>
          </FieldRow>
          {bandbreedteModus === "PER_PRODUCT" && (
            <p className="rounded-md border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
              Onderdelen met een bandbreedte-prijs (in te stellen bij het onderdeel zelf) tellen mee
              als bandbreedte. Onderdelen met een vaste prijs tellen in beide scenario&apos;s hetzelfde
              mee.
            </p>
          )}
          {bandbreedteModus === "TOTAAL" && (
            <>
              <p className="rounded-md border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                Alle regels rekenen met hun vaste prijs; daarna wordt op het eindtotaal onderstaande
                marge toegepast.
              </p>
              <FieldRow>
                <Field
                  label="Marge omlaag"
                  htmlFor="bandbreedteMargeOmlaag"
                  error={fieldErrors?.bandbreedteMargeOmlaag}
                >
                  <CurrencyInput
                    id="bandbreedteMargeOmlaag"
                    name="bandbreedteMargeOmlaag"
                    defaultValue={costSettings.bandbreedteMargeOmlaag}
                    suffix="%"
                    symbol={false}
                  />
                </Field>
                <Field
                  label="Marge omhoog"
                  htmlFor="bandbreedteMargeOmhoog"
                  error={fieldErrors?.bandbreedteMargeOmhoog}
                >
                  <CurrencyInput
                    id="bandbreedteMargeOmhoog"
                    name="bandbreedteMargeOmhoog"
                    defaultValue={costSettings.bandbreedteMargeOmhoog}
                    suffix="%"
                    symbol={false}
                  />
                </Field>
              </FieldRow>
            </>
          )}
          {bandbreedteModus !== "TOTAAL" && (
            <>
              <input
                type="hidden"
                name="bandbreedteMargeOmlaag"
                value={costSettings.bandbreedteMargeOmlaag}
              />
              <input
                type="hidden"
                name="bandbreedteMargeOmhoog"
                value={costSettings.bandbreedteMargeOmhoog}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Overig</CardTitle>
          <CardDescription>Algemene instellingen voor deze rekentool.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldRow>
            <AccountDefaultField
              label="Btw-percentage"
              htmlFor="btwPercentage"
              valueName="btwPercentage"
              useAccountName="gebruiktAccountBtw"
              useAccountDefault={costSettings.gebruiktAccountBtw}
              accountValue={accountDefaults.standaardBtwPercentage}
              accountSuffix="%"
              defaultValue={costSettings.btwPercentage}
              suffix="%"
              symbol={false}
              error={fieldErrors?.btwPercentage}
              help="kosteninstellingen.btw"
            />
          </FieldRow>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Opslaan…" : "Instellingen opslaan"}
        </Button>
      </div>
      <BevestigDialoog open={wissel !== null} titel="Rekenen met een andere eenheid?" onBevestig={() => void bevestigEenheid()} onAnnuleer={() => { setWissel(null); setWisselFout(null); }} bezig={wisselBezig} fout={wisselFout}>
        {wissel && <EenheidWisselUitleg naar={wissel.naar} tools={wissel.tools} />}
      </BevestigDialoog>
    </form>
  );
}

// "Gebruik accountinstelling" / "Eigen waarde" — het defaults-cascade-patroon
// uit Levering A (zie resolveCostSettings in app/lib/tools.ts). Het invoerveld
// blijft bewust altijd interactief (nooit disabled): een uitgeschakeld veld
// stuurt in een gewoon HTML-formulier geen waarde mee, en de kolom moet altijd
// een concrete "laatst bekende" waarde behouden voor het geval de vakman later
// weer naar "eigen waarde" overschakelt. Bij "gebruikt account" telt de
// ingevulde waarde alleen niet mee — dat maakt de gedimde stijl hieronder
// duidelijk.
function AccountDefaultField({
  label,
  htmlFor,
  valueName,
  useAccountName,
  useAccountDefault,
  accountValue,
  accountSuffix = "",
  defaultValue,
  suffix,
  symbol = true,
  error,
  help,
}: {
  label: string;
  htmlFor: string;
  valueName: string;
  useAccountName: string;
  useAccountDefault: boolean;
  accountValue: number;
  accountSuffix?: string;
  defaultValue: number;
  suffix?: string;
  symbol?: boolean;
  error?: string;
  help?: HelpContentKey;
}) {
  const [gebruiktAccount, setGebruiktAccount] = useState(useAccountDefault);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5">
          <Label htmlFor={htmlFor}>{label}</Label>
          {help && <HelpTip contentKey={help} />}
        </span>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            name={useAccountName}
            checked={gebruiktAccount}
            onChange={(e) => setGebruiktAccount(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-input accent-primary"
          />
          Gebruik accountinstelling ({symbol ? formatCurrency(accountValue) : `${accountValue}${accountSuffix}`})
        </label>
      </span>
      <div className={cn(gebruiktAccount && "opacity-50")}>
        <CurrencyInput
          id={htmlFor}
          name={valueName}
          defaultValue={defaultValue}
          suffix={suffix}
          symbol={symbol}
        />
      </div>
      {gebruiktAccount ? (
        <p className="text-xs text-muted-foreground">Volgt de accountinstelling — vink uit voor een eigen waarde.</p>
      ) : (
        error && <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}

function CostTypeCard({
  title,
  description,
  enabled,
  onToggle,
  toggleName,
  visibleName,
  visibleDefault,
  children,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: (value: boolean) => void;
  toggleName: string;
  visibleName: string;
  visibleDefault: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Switch
          name={toggleName}
          defaultChecked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
        />
      </CardHeader>
      <CardContent
        className={cn("flex flex-col gap-4", !enabled && "opacity-50")}
        inert={!enabled}
      >
        {children}
        <div className="flex items-center gap-1.5 border-t border-border pt-4">
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              name={visibleName}
              defaultChecked={visibleDefault}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Eye className="h-4 w-4 text-muted-foreground" />
            Zichtbaar voor klant
            <span className="text-muted-foreground">
              — telt mee in het totaal, maar de aparte regel wordt verborgen als je dit uitzet.
            </span>
          </label>
          <HelpTip contentKey="kosteninstellingen.zichtbaarVsActief" />
        </div>
      </CardContent>
    </Card>
  );
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function Field({
  label,
  htmlFor,
  children,
  error,
  help,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  error?: string;
  help?: HelpContentKey;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1.5">
        <Label htmlFor={htmlFor}>{label}</Label>
        {help && <HelpTip contentKey={help} />}
      </span>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function CurrencyInput({
  suffix,
  symbol = true,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  suffix?: string;
  symbol?: boolean;
}) {
  return (
    <div className="relative">
      {symbol && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          €
        </span>
      )}
      <DecimalInput
        className={cn(symbol && "pl-7", suffix && "pr-14", className)}
        {...props}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  );
}
