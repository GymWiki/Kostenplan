"use client";

import { useActionState, useState } from "react";
import { Lock } from "lucide-react";
import { updateBrandingAction } from "@/app/lib/actions/branding";
import { Button } from "@/app/components/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/app/components/shadcn/card";
import { Input } from "@/app/components/shadcn/input";
import { Label } from "@/app/components/shadcn/label";
import { NativeSelect as Select } from "@/app/components/shadcn/native-select";
import { Textarea } from "@/app/components/shadcn/textarea";
import { Switch } from "@/app/components/ui/switch";
import { PhotoInput } from "@/app/components/ui/photo-input";
import { cn } from "@/app/lib/cn";
import { lettertypeOpties } from "@/app/lib/fonts";
import { contrastAgainstWhite } from "@/app/lib/color";
import { AutoBranding, type AutoBrandingResult } from "./auto-branding";
import type { Branding, Lettertype, SubscriptionTier } from "@/app/generated/prisma/client";

export function BrandingForm({
  toolId,
  branding,
  subscriptionTier,
  email,
}: {
  toolId: string;
  branding: Branding;
  subscriptionTier: SubscriptionTier;
  email: string;
}) {
  const [state, formAction, pending] = useActionState(updateBrandingAction.bind(null, toolId), null);
  const [toonTelefoonnummer, setToonTelefoonnummer] = useState(branding.toonTelefoonnummer);

  // Gecontroleerd (i.p.v. de eerdere defaultValue/eigen-state-per-veld
  // opzet) zodat "Toepassen" in AutoBranding hieronder deze velden
  // programmatisch kan vullen — de gebruiker kan ze daarna nog gewoon met
  // de hand bijstellen vóór het opslaan. Alleen de aangevinkte velden in
  // AutoBranding zitten in `result`, dus handleApply raakt nooit meer aan
  // dan de gebruiker daar expliciet koos.
  const [primaireKleur, setPrimaireKleur] = useState(branding.primaireKleur);
  const [achtergrondKleur, setAchtergrondKleur] = useState(branding.achtergrondKleur);
  const [lettertype, setLettertype] = useState<Lettertype>(branding.lettertype);
  const [customTitel, setCustomTitel] = useState(branding.customTitel ?? "");
  const [welkomstTekst, setWelkomstTekst] = useState(branding.welkomstTekst ?? "");
  // Los van branding.logoUrl: alleen gezet zodra AutoBranding een
  // gevonden logo toepast (die staat al in onze eigen Supabase Storage —
  // zie app/lib/branding-extract.ts). PhotoInput toont 'm via currentUrl,
  // en het hidden veld hieronder laat updateBrandingAction 'm overnemen
  // zonder dat er een echte file-upload aan te pas komt.
  const [extractedLogoUrl, setExtractedLogoUrl] = useState<string | null>(null);

  const magPersonaliserenUiterlijk = subscriptionTier !== "GRATIS";

  function handleApply(result: AutoBrandingResult) {
    if (result.primaireKleur) setPrimaireKleur(result.primaireKleur);
    if (result.lettertype) setLettertype(result.lettertype);
    if (result.customTitel !== undefined) setCustomTitel(result.customTitel);
    if (result.welkomstTekst !== undefined) setWelkomstTekst(result.welkomstTekst);
    if (result.logoUrl) setExtractedLogoUrl(result.logoUrl);
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive" aria-live="polite">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground" aria-live="polite">
          Branding opgeslagen.
        </p>
      )}

      <AutoBranding onApply={handleApply} magPersonaliserenUiterlijk={magPersonaliserenUiterlijk} />

      <Card>
        <CardHeader>
          <CardTitle>Visuele identiteit</CardTitle>
          <CardDescription>Je logo en huisstijlkleuren.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5" data-edit-field="logo">
            <Label>Logo</Label>
            <PhotoInput
              currentUrl={extractedLogoUrl ?? branding.logoUrl}
              name="logo"
              label="Logo"
              thumbnailClassName="h-16 w-16 shrink-0 rounded-md border border-border bg-white object-contain p-1"
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            />
            {extractedLogoUrl && (
              <input type="hidden" name="extractedLogoUrl" value={extractedLogoUrl} />
            )}
            <p className="text-xs text-muted-foreground">
              Wordt getoond bovenaan je rekentool in plaats van het Kostenplan-merkteken. JPG,
              PNG, WEBP, GIF of SVG, max 5MB.
            </p>
          </div>

          {!magPersonaliserenUiterlijk && (
            <p className="flex items-center gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Kleuren en lettertype aanpassen kan vanaf het Plus-abonnement. Kies een pakket onder{" "}
              <a href="/dashboard/abonnement" className="font-medium underline">Profiel &rsaquo; Abonnement</a> om ze te ontgrendelen.
            </p>
          )}

          <div
            data-edit-field="kleuren"
            tabIndex={-1}
            className={cn(
              "grid gap-4 sm:grid-cols-2",
              !magPersonaliserenUiterlijk && "pointer-events-none opacity-50"
            )}
          >
            <ColorField
              label="Primaire kleur"
              name="primaireKleur"
              value={primaireKleur}
              onChange={setPrimaireKleur}
              helper="Gebruikt voor knoppen, de header en acties — met witte tekst erop."
              warnLightAgainstWhite
            />
            <ColorField
              label="Achtergrondkleur"
              name="achtergrondKleur"
              value={achtergrondKleur}
              onChange={setAchtergrondKleur}
              helper="De paginaondergrond van je rekentool."
            />
          </div>

          <div
            className={cn(
              "flex flex-col gap-1.5",
              !magPersonaliserenUiterlijk && "pointer-events-none opacity-50"
            )}
          >
            <Label htmlFor="lettertype">Lettertype</Label>
            <Select
              id="lettertype"
              name="lettertype"
              value={lettertype}
              onChange={(e) => setLettertype(e.target.value as Lettertype)}
            >
              {lettertypeOpties.map((optie) => (
                <option key={optie.value} value={optie.value}>
                  {optie.label}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Content & Copywriting</CardTitle>
          <CardDescription>De teksten die je klanten te zien krijgen.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="customTitel">Custom titel (optioneel)</Label>
            <Input
              id="customTitel"
              data-edit-field="titel"
              name="customTitel"
              placeholder="Bereken je project met {bedrijfsnaam}…"
              value={customTitel}
              onChange={(e) => setCustomTitel(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Gebruik <code className="text-foreground">{"{bedrijfsnaam}"}</code> om automatisch
              je bedrijfsnaam in te vullen. Leeg = standaardtitel.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="welkomstTekst">Welkomsttekst (optioneel)</Label>
            <Textarea
              id="welkomstTekst"
              data-edit-field="intro"
              name="welkomstTekst"
              placeholder="Fijn dat je een offerte overweegt! Stel hieronder je project samen.…"
              value={welkomstTekst}
              onChange={(e) => setWelkomstTekst(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bedankTekst">Bedankttekst na aanvraag</Label>
            <Textarea
              id="bedankTekst"
              name="bedankTekst"
              required
              defaultValue={branding.bedankTekst}
            />
            <p className="text-xs text-muted-foreground">
              Verschijnt zodra een klant op &ldquo;Offerte aanvragen&rdquo; klikt.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bedrijfsgegevens tonen</CardTitle>
          <CardDescription>Laat klanten direct zien hoe ze je kunnen bereiken.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <label className="flex items-start gap-3 rounded-md border border-border p-3">
            <Switch
              name="toonEmail"
              aria-label="E-mailadres tonen"
              defaultChecked={branding.toonEmail}
              className="mt-0.5"
            />
            <span>
              <span className="block text-sm font-medium text-foreground">
                E-mailadres tonen
              </span>
              <span className="block text-sm text-muted-foreground">{email}</span>
            </span>
          </label>

          <div className="flex flex-col gap-3 rounded-md border border-border p-3">
            <label className="flex items-start gap-3">
              <Switch
                name="toonTelefoonnummer"
                aria-label="Telefoonnummer tonen"
                checked={toonTelefoonnummer}
                onChange={(e) => setToonTelefoonnummer(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-sm font-medium text-foreground">Telefoonnummer tonen</span>
            </label>
            {toonTelefoonnummer && (
              <Input
                name="telefoonnummer"
                aria-label="Telefoonnummer"
                type="tel"
                autoComplete="tel"
                placeholder="06 12345678…"
                defaultValue={branding.telefoonnummer ?? ""}
              />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="contactPositie">Positie op de rekentool</Label>
            <Select id="contactPositie" name="contactPositie" defaultValue={branding.contactPositie}>
              <option value="BOVENAAN">Bovenaan</option>
              <option value="ONDERAAN">Onderaan</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Offerte-standaarden</CardTitle>
          <CardDescription>
            Vullen een nieuw offerteconcept vast in — per offerte daarna nog gewoon aan te passen.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="offerteIntroTekst">Standaard introtekst</Label>
            <Textarea
              id="offerteIntroTekst"
              name="offerteIntroTekst"
              placeholder="Bedankt voor je aanvraag! Hierbij onze offerte.…"
              defaultValue={branding.offerteIntroTekst ?? ""}
              rows={3}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="offerteVoorwaardenTekst">Standaard voorwaarden</Label>
            <Textarea
              id="offerteVoorwaardenTekst"
              name="offerteVoorwaardenTekst"
              placeholder="Prijzen zijn inclusief btw. Deze offerte is vrijblijvend.…"
              defaultValue={branding.offerteVoorwaardenTekst ?? ""}
              rows={3}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="offerteGeldigheidsdagen">Standaard geldigheidsduur (dagen)</Label>
            <Input
              id="offerteGeldigheidsdagen"
              name="offerteGeldigheidsdagen"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              defaultValue={branding.offerteGeldigheidsdagen}
              className="max-w-32"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Opslaan…" : "Branding opslaan"}
        </Button>
      </div>
    </form>
  );
}

function ColorField({
  label,
  name,
  value,
  onChange,
  helper,
  warnLightAgainstWhite = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  helper: string;
  warnLightAgainstWhite?: boolean;
}) {
  const swatchValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000";
  const contrast = warnLightAgainstWhite ? contrastAgainstWhite(value) : null;
  const laagContrast = contrast !== null && contrast < 2;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={swatchValue}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} kiezen`}
          className="h-11 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-card p-1"
        />
        <Input
          id={name}
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={7}
          className="font-mono uppercase"
        />
      </div>
      <p className="text-xs text-muted-foreground">{helper}</p>
      {laagContrast && (
        <p className="text-xs text-warning">
          Deze kleur is vrij licht — de witte tekst in de header en knoppen kan lastig leesbaar
          worden. Kies een iets donkerder tint voor beter contrast.
        </p>
      )}
    </div>
  );
}
