"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowDownUp, ArrowUp, ChevronRight, Globe, Plus, Ruler } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { DropdownMenu, type DropdownMenuItem } from "@/app/components/ui/dropdown-menu";
import { Switch } from "@/app/components/ui/switch";
import { KopActie, KopInstellen } from "@/app/components/mobile/mobiele-kop";
import { MobieleSheet } from "@/app/components/mobile/mobiele-sheet";
import { SegmentedControl } from "@/app/components/mobile/segmented-control";
import { StickyActiebalk } from "@/app/components/mobile/sticky-actiebalk";
import { PRODUCT_ICONS } from "@/app/lib/icons";
import { formatCurrency } from "@/app/lib/format";
import {
  bouwPreviewProduct,
  draftVanProduct,
  kortEenheid,
  methodeLabel,
  methodeVanProduct,
  voorbeeldHoeveelheidVoor,
  type ProductMetRelaties,
} from "@/app/lib/werkzaamheid";
import { berekenKostenOpbouw, prijsRange } from "@/app/lib/werkzaamheid-kosten";
import { formatEuroKort } from "@/app/lib/pricing/format";
import { useTarieven } from "../tarieven-context";
import { OnderdeelNaam } from "./onderdeel-naam";
import { autosaveVangnet } from "../producten/editor/use-autosave";
import type { Waarschuwing } from "@/app/portaal/[slug]/bewerkbaar";
import type { Modus } from "./rekentool-editor";

export type SnelSoort = "prijzen" | "tempo";

// Korte bedragen voor samenvattingen: €28 of €28,50.
export const bedragKort = formatEuroKort;

// Mobiele weergave van de rekentool-editor (< 768 px): één ding per scherm.
// Bewerken = lijst met werkzaamheden (aan/uit, snel prijzen of werktempo
// aanpassen, tik opent het scherm van die werkzaamheid) plus Uiterlijk,
// Resultaat en Aanvraagformulier; Voorbeeld = de echte klant-rekentool.
// Alle gegevens en acties komen van RekentoolEditor (dezelfde state).
export function MobieleEditor({
  naam,
  isAangepast,
  producten,
  waarschuwingen,
  modus,
  setModus,
  tabel,
  paneel,
  setPaneel,
  kopNode,
  paneelInhoud,
  statusNode,
  zetZichtbaar,
  verplaats,
  menu,
  voorbeeld,
  renderWerkzaamheid,
  gast,
  onTerug,
  meldingNode,
  onHernoem,
  focusNaamId,
  onNaamGefocust,
}: {
  // De naam van het open onderdeel wijzigen (titel van de sheet), en de cursor in het veld bij een nieuw leeg onderdeel.
  onHernoem: (naam: string) => void;
  focusNaamId: string | null;
  onNaamGefocust: () => void;
  // Kop van de open pagina ("← Terug" + titel); leeg in het hoofdmenu.
  kopNode: React.ReactNode;
  naam: string;
  isAangepast: boolean;
  producten: ProductMetRelaties[];
  waarschuwingen: Record<string, Waarschuwing>;
  modus: Modus;
  setModus: (m: Modus) => void | Promise<void>;
  // De tabelmodus (alleen gevuld in modus "tabel").
  tabel: React.ReactNode;
  paneel: string;
  setPaneel: (p: string) => void;
  paneelInhoud: React.ReactNode;
  statusNode: React.ReactNode;
  zetZichtbaar: (id: string, aan: boolean) => void;
  verplaats: (id: string, richting: -1 | 1) => void;
  menu: DropdownMenuItem[];
  voorbeeld: React.ReactNode;
  renderWerkzaamheid: (product: ProductMetRelaties, mobiel: "scherm" | SnelSoort) => React.ReactNode;
  gast: boolean;
  // Terug naar Rekentools (of de homepage voor gasten); slaat eerst op.
  onTerug: () => void;
  meldingNode?: React.ReactNode;
}) {
  const { costSettings } = useTarieven();
  const [snel, setSnel] = useState<{ id: string; soort: SnelSoort } | null>(null);
  const [volgordeOpen, setVolgordeOpen] = useState(false);
  const [voorbeeldGezien, setVoorbeeldGezien] = useState(modus === "uitproberen");
  const werkId = paneel.startsWith("werkzaamheid:") ? paneel.slice(13) : null;
  const werkProduct = werkId ? producten.find((p) => p.id === werkId) : undefined;
  const snelProduct = snel ? producten.find((p) => p.id === snel.id) : undefined;

  const rijen = useMemo(
    () =>
      producten.map((p) => {
        const preview = bouwPreviewProduct({ toolId: p.toolId, draft: draftVanProduct(p), origineel: p });
        const eenheid = kortEenheid(preview.eenheid);
        const hoeveelheid = voorbeeldHoeveelheidVoor(preview.eenheid);
        const opbouw = berekenKostenOpbouw({ product: preview, optieId: null, hoeveelheid, costSettings });
        const range = prijsRange(preview);
        const aantalMat = p.materiaalCategorieen.flatMap((c) => c.materialen.filter((m) => m.actief)).length;
        const voorbeeldAantal = p.materiaalCategorieen.flatMap((c) => c.materialen.filter((m) => m.actief && m.isVoorbeeld)).length;
        return {
          p,
          eenheid,
          hoeveelheid,
          klantPrijs: opbouw.totaal * (1 + (costSettings.btwPercentage ?? 21) / 100),
          samenvatting: `${methodeLabel(methodeVanProduct(p))} · ${aantalMat} ${aantalMat === 1 ? "materiaal" : "materialen"}${range ? ` · ${bedragKort(range.min)}${range.max !== range.min ? `–${bedragKort(range.max)}` : ""}` : ""}`,
          voorbeeldAantal,
        };
      }),
    [producten, costSettings]
  );

  return (
    <div className="flex flex-col gap-4 md:hidden">
      <KopInstellen titel={naam} onTerug={onTerug} />
      <KopActie>
        <DropdownMenu
          ariaLabel="Meer acties voor deze rekentool"
          items={[
            { label: "Volgorde wijzigen", icon: ArrowDownUp, disabled: producten.length < 2, onSelect: () => setVolgordeOpen(true) },
            ...menu,
          ]}
          className="h-11 w-11"
        />
      </KopActie>
      <div className="flex items-center gap-3">
        <Button type="button" className="min-w-0 flex-1" onClick={() => setPaneel(gast ? "account" : "website")}>
          <Globe aria-hidden="true" />
          {gast ? "Account maken" : "Zet op mijn website"}
        </Button>
        <span aria-live="polite" className="shrink-0 text-xs text-muted-foreground">
          {statusNode}
        </span>
      </div>

      <SegmentedControl
        label="Bewerken, tabel of voorbeeld"
        waarde={modus}
        onChange={(m) => {
          if (m === "uitproberen") setVoorbeeldGezien(true);
          void setModus(m);
        }}
        opties={[
          { waarde: "bewerken", label: "Bewerken" },
          ...(gast ? [] : [{ waarde: "tabel" as const, label: "Tabel" }]),
          { waarde: "uitproberen", label: "Voorbeeld" },
        ]}
      />
      {meldingNode}

      {modus === "uitproberen" && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Testmodus: er wordt geen aanvraag verstuurd.
        </p>
      )}
      {modus === "tabel" && (
        <div className="-mx-4 flex" style={{ height: "calc(100dvh - 13rem)" }}>
          {tabel}
        </div>
      )}
      {/* Het voorbeeld blijft na het eerste openen geladen (zo staat het direct klaar). */}
      <div className={modus === "uitproberen" ? "-mx-4 -mb-24 overflow-hidden" : "hidden"} style={modus === "uitproberen" ? { height: "calc(100dvh - 11rem)" } : undefined}>
        {voorbeeldGezien && voorbeeld}
      </div>

      {modus === "bewerken" && paneel === "start" && (
        <>
          {kopNode}
          {isAangepast && (
            <button
              type="button"
              onClick={() => setPaneel("aangepast")}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-example bg-example/15 px-3 py-2 text-left text-sm font-semibold text-foreground"
            >
              Deze rekentool is op maat gebouwd (Aangepast)
              <span className="underline">Bekijken</span>
            </button>
          )}

          <section aria-labelledby="mk-werk" className="flex flex-col gap-2">
            <h2 id="mk-werk" className="sr-only">
              Je onderdelen
            </h2>
            {rijen.length === 0 && <p className="rounded-xl border border-border bg-card p-4 text-base text-foreground">Je hebt nog geen onderdelen. Voeg er een toe.</p>}
            <ul className="flex flex-col gap-3">
              {rijen.map(({ p, eenheid, hoeveelheid, klantPrijs, samenvatting, voorbeeldAantal }) => {
                const Icoon = (p.icoon && PRODUCT_ICONS[p.icoon]) || Ruler;
                const blokkade = waarschuwingen[`werkzaamheid:${p.id}`]?.soort === "blokkade";
                return (
                  <li key={p.id} className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className={p.actief ? undefined : "opacity-60"}>
                    <button
                      type="button"
                      onClick={() => setPaneel(`werkzaamheid:${p.id}`)}
                      className="flex min-h-20 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                        <Icoon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-semibold text-foreground">{p.naam}</span>
                        <span className="block break-words text-sm text-muted-foreground">{samenvatting}</span>
                        <span className="block text-sm text-foreground">
                          {hoeveelheid} {eenheid} kost je klant {formatCurrency(klantPrijs)} incl. btw
                        </span>
                        {voorbeeldAantal > 0 && (
                          <span className="mt-1 inline-block rounded-full bg-example/25 px-2 py-0.5 text-xs font-semibold text-foreground">
                            {voorbeeldAantal === 1 ? "1 voorbeeldprijs" : `${voorbeeldAantal} voorbeeldprijzen`}
                          </span>
                        )}
                        {blokkade && <span className="block text-sm font-medium text-destructive">Voeg een materiaal toe</span>}
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                    <div className="grid grid-cols-2 gap-2 border-t border-border px-2 pt-1">
                      <button type="button" onClick={() => setSnel({ id: p.id, soort: "prijzen" })} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold text-primary">
                        Prijzen
                      </button>
                      <button type="button" onClick={() => setSnel({ id: p.id, soort: "tempo" })} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold text-primary">
                        Werktempo
                      </button>
                    </div>
                    </div>
                    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-2 border-t border-border px-4 text-sm font-semibold text-foreground">
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2">
                        Zichtbaar
                        {!p.actief && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">Verborgen voor klanten</span>}
                      </span>
                      <Switch checked={p.actief} onChange={(e) => zetZichtbaar(p.id, e.target.checked)} aria-label={`Zichtbaar voor klanten: ${p.naam}`} />
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          <StickyActiebalk>
            <Button type="button" size="lg" className="flex-1" onClick={() => setPaneel("toevoegen")}>
              <Plus className="h-5 w-5" aria-hidden="true" /> Onderdeel
            </Button>
          </StickyActiebalk>
        </>
      )}

      {/* Eén onderdeel: een eigen pagina met de naam bovenaan. */}
      {modus === "bewerken" && werkProduct && (
        <div className="flex flex-col gap-4" {...autosaveVangnet}>
          {kopNode}
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              {(() => {
                const Icoon = (werkProduct.icoon && PRODUCT_ICONS[werkProduct.icoon]) || Ruler;
                return <Icoon className="h-5 w-5" aria-hidden="true" />;
              })()}
            </span>
            <div className="min-w-0 flex-1">
              <OnderdeelNaam key={werkProduct.id} modus="tik" waarde={werkProduct.naam} onSla={onHernoem} focusBijStart={focusNaamId === werkProduct.id} onGefocust={onNaamGefocust} />
            </div>
          </div>
          {renderWerkzaamheid(werkProduct, "scherm")}
        </div>
      )}

      {/* Hoofdmenu en alle andere pagina's (de kop zit in de inhoud). */}
      {modus === "bewerken" && paneel !== "start" && !werkProduct && paneelInhoud}

      <MobieleSheet
        open={Boolean(snelProduct)}
        onClose={() => setSnel(null)}
        titel={snelProduct ? `${snelProduct.naam}: ${snel?.soort === "prijzen" ? "prijzen" : "werktempo"}` : ""}
        beginStand={snel?.soort === "prijzen" ? "volledig" : "half"}
      >
        {snelProduct && snel && renderWerkzaamheid(snelProduct, snel.soort)}
      </MobieleSheet>

      <MobieleSheet open={volgordeOpen} onClose={() => setVolgordeOpen(false)} titel="Volgorde wijzigen">
        <ul className="flex flex-col gap-2">
          {producten.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-base font-medium text-foreground">{p.naam}</span>
              <button type="button" aria-label={`${p.naam} omhoog`} disabled={i === 0} onClick={() => verplaats(p.id, -1)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-input disabled:opacity-40">
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" aria-label={`${p.naam} omlaag`} disabled={i === producten.length - 1} onClick={() => verplaats(p.id, 1)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-input disabled:opacity-40">
                <ArrowDown className="h-5 w-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </MobieleSheet>
    </div>
  );
}
