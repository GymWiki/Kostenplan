"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, GripVertical, MoreHorizontal } from "lucide-react";
import { Checkbox } from "@/app/components/shadcn/checkbox";
import { Switch } from "@/app/components/shadcn/switch";
import { DropdownMenu, type DropdownMenuItem } from "@/app/components/ui/dropdown-menu";
import { cn } from "@/app/lib/cn";
import { METHODE_OPTIES } from "@/app/lib/werkzaamheid";
import { parseGetal } from "@/app/lib/getal";
import { KOLOMMEN, type Kolom, type TabelRij } from "@/app/lib/tabel/model";

import { KAART_RIJ_HOOGTE, maten, rasterBreedte, RIJ_HOOGTE as VLAK_RIJ_HOOGTE } from "@/app/lib/tabel/kolom-layout";

const OVERSCAN = 8;
const NUMERIEK: Kolom[] = ["prijs", "prijsMin", "prijsMax", "vervangt", "tempo"];
const SELECT_KOLOMMEN: Kolom[] = ["eenheid", "type"];

export type Cel = { rij: number; kolom: number };
export type Bewerking = { rij: string; kolom: Kolom; tekst: string; nieuw: boolean };
export type Ongeldig = { tekst: string; melding: string };
export const celSleutel = (rijKey: string, kolom: Kolom) => `${rijKey}|${kolom}`;

const euro = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function toonWaarde(kolom: Kolom, tekst: string): string {
  if (kolom === "prijs" || kolom === "prijsMin" || kolom === "prijsMax") {
    if (tekst.trim() === "") return "";
    const r = parseGetal(tekst, { soort: "bedrag" });
    return r.ok ? euro.format(r.waarde) : tekst;
  }
  return tekst;
}

export type GridProps = {
  rijen: TabelRij[];
  kolommen: Kolom[];
  selectie: ReadonlySet<string>;
  actief: Cel | null;
  bewerking: Bewerking | null;
  ongeldig: ReadonlyMap<string, Ongeldig>;
  sorteer: { kolom: Kolom; richting: "oplopend" | "aflopend" } | null;
  kanSleep: boolean;
  extraEenheden: (rij: TabelRij) => string[];
  onSorteer: (k: Kolom) => void;
  onActief: (c: Cel, opties?: { bewerk?: boolean }) => void;
  onBewerkTekst: (tekst: string) => void;
  onCommit: (richting: "omlaag" | "rechts" | "links" | "blijf") => void;
  onAnnuleer: () => void;
  onStartBewerken: (c: Cel, beginTekst?: string) => void;
  onToggleSelectie: (rijIndex: number, shift: boolean) => void;
  onToggleAlles: () => void;
  onToggleGroep: (rij: TabelRij) => void;
  onInklappen: (rij: TabelRij) => void;
  onZetActief: (rij: TabelRij, aan: boolean) => void;
  onKies: (rij: TabelRij, kolom: Kolom, tekst: string) => void;
  onVoegToe: (rij: TabelRij) => void;
  onVerplaats: (rij: TabelRij, naarIndex: number) => void;
  onToets: (e: React.KeyboardEvent, c: Cel) => void;
  menuVoor: (rij: TabelRij) => DropdownMenuItem[];
  // Compacte lijst (smalle telefoon): naam met eenheid eronder, prijs en schakelaar.
  kaart: boolean;
};

export function TabelGrid(p: GridProps) {
  const { rijen, kolommen } = p;
  const schermRef = useRef<HTMLDivElement>(null);
  const [venster, setVenster] = useState({ top: 0, hoogte: 600 });
  const [sleep, setSleep] = useState<{ van: string; over: string | null } | null>(null);

  const RIJ_HOOGTE = p.kaart ? KAART_RIJ_HOOGTE : VLAK_RIJ_HOOGTE;
  const kopHoogte = VLAK_RIJ_HOOGTE;
  const m = maten(p.kaart);
  const SELECTIE_BREEDTE = m.selectie;
  const NAAM_MIN = m.naamMin;
  const rasterKolommen = `${m.selectie}px ${kolommen.map((k, i) => (i === 0 ? `minmax(${m.naamMin}px, 1fr)` : `${m.kolom(k)}px`)).join(" ")} ${m.actie}px`;
  const minBreedte = rasterBreedte(kolommen, p.kaart);

  useLayoutEffect(() => {
    const el = schermRef.current;
    if (!el) return;
    const meet = () => setVenster({ top: el.scrollTop, hoogte: el.clientHeight });
    meet();
    const o = new ResizeObserver(meet);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const van = Math.max(0, Math.floor(venster.top / RIJ_HOOGTE) - OVERSCAN);
  const tot = Math.min(rijen.length, Math.ceil((venster.top + venster.hoogte) / RIJ_HOOGTE) + OVERSCAN);

  // De actieve cel moet in beeld blijven bij pijltjes en tabben.
  const actiefRij = p.actief?.rij;
  useEffect(() => {
    const el = schermRef.current;
    if (!el || actiefRij === undefined) return;
    const top = actiefRij * RIJ_HOOGTE;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + RIJ_HOOGTE > el.scrollTop + el.clientHeight - kopHoogte) el.scrollTop = top + RIJ_HOOGTE - el.clientHeight + kopHoogte;
  }, [actiefRij, RIJ_HOOGTE, kopHoogte]);

  // Na een commit of annuleren: de focus terug naar de actieve cel (anders valt het toetsenbord weg).
  const focusRef = useRef<HTMLDivElement | null>(null);
  const bewerkt = p.bewerking !== null;
  const actiefKey = p.actief ? `${p.actief.rij}:${p.actief.kolom}` : "";
  const wasBewerkt = useRef(false);
  useEffect(() => {
    const net = wasBewerkt.current && !bewerkt; // het invoerveld is net verdwenen: de focus is dan op <body> gevallen
    wasBewerkt.current = bewerkt;
    if (!bewerkt && focusRef.current && (net || document.activeElement?.closest?.("[data-tabel-raster]"))) focusRef.current.focus({ preventScroll: true });
  }, [bewerkt, actiefKey]);

  const alleGeselecteerd = rijen.some((r) => r.soort !== "groep") && rijen.filter((r) => r.soort !== "groep").every((r) => p.selectie.has(r.key));
  const sorteerRicht = (k: Kolom) => (p.sorteer?.kolom === k ? (p.sorteer.richting === "oplopend" ? "ascending" : "descending") : "none");

  const kopStijl = "sticky top-0 z-20 flex h-9 items-center border-b border-border bg-muted px-2 text-xs font-medium text-muted-foreground";

  const renderCel = useCallback(
    (rij: TabelRij, rijIndex: number, k: Kolom, ki: number) => {
      const isActief = p.actief?.rij === rijIndex && p.actief.kolom === ki;
      const key = celSleutel(rij.key, k);
      const fout = p.ongeldig.get(key);
      const bewerkbaar = rij.bewerkbaar.includes(k);
      const editing = p.bewerking && p.bewerking.rij === rij.key && p.bewerking.kolom === k;
      const waarde = rij.waarden[k];
      const rechts = NUMERIEK.includes(k) || k === "btw";
      const isKop = rij.soort === "onderdeel";
      const sticky = ki === 0;
      const basis = cn(
        "relative flex h-full min-w-0 items-center border-b border-border/40 px-2 text-sm outline-none",
        rechts && "justify-end text-right tabular-nums",
        sticky && "sticky z-10 bg-background",
        !bewerkbaar && !isKop && "text-muted-foreground",
        isKop && "font-medium text-foreground",
        isActief && "ring-2 ring-inset ring-ring",
        fout && "bg-destructive/10 ring-2 ring-inset ring-destructive",
        k === "prijs" && rij.prijsOntbreekt && !fout && rij.soort !== "onderdeel" && "shadow-[inset_2px_0_0_0_var(--color-destructive)]"
      );
      const stijl = sticky ? { left: SELECTIE_BREEDTE } : undefined;
      const gemeenschappelijk = {
        role: "gridcell" as const,
        "data-kolom": k,
        "aria-colindex": ki + 2,
        "aria-selected": isActief || undefined,
        "aria-invalid": fout ? true : undefined,
        "aria-readonly": !bewerkbaar || undefined,
        tabIndex: isActief ? 0 : -1,
        ref: isActief ? focusRef : undefined,
        title: fout?.melding,
        onFocus: () => {
          if (!isActief) p.onActief({ rij: rijIndex, kolom: ki });
        },
        onMouseDown: () => {
          if (!isActief) p.onActief({ rij: rijIndex, kolom: ki });
        },
        onDoubleClick: () => bewerkbaar && p.onStartBewerken({ rij: rijIndex, kolom: ki }),
        onKeyDown: (e: React.KeyboardEvent) => p.onToets(e, { rij: rijIndex, kolom: ki }),
        style: stijl,
      };

      if (rij.soort === "groep") return null;

      if (k === "actief" && bewerkbaar) {
        return (
          <div key={k} {...gemeenschappelijk} className={cn(basis, "gap-2")}>
            <Switch
              size="sm"
              checked={rij.actief}
              onCheckedChange={(aan) => p.onZetActief(rij, aan)}
              aria-label={`Zichtbaar voor klanten: ${rij.waarden.naam || "zonder naam"}`}
              tabIndex={-1}
            />
          </div>
        );
      }

      if (editing && p.bewerking) {
        if (SELECT_KOLOMMEN.includes(k)) {
          const opties = k === "type" ? ["Extra optie", "Toeslag"] : rij.soort === "onderdeel" ? METHODE_OPTIES.map((o) => o.label) : p.extraEenheden(rij);
          return (
            <div key={k} {...gemeenschappelijk} className={basis}>
              <select
                autoFocus
                aria-label={`${KOLOMMEN.find((x) => x.key === k)!.label} van ${rij.waarden.naam}`}
                value={opties.includes(p.bewerking.tekst) ? p.bewerking.tekst : ""}
                className="h-8 w-full rounded border border-input bg-background px-1 text-sm"
                onChange={(e) => p.onKies(rij, k, e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Escape") p.onAnnuleer();
                }}
                onBlur={p.onAnnuleer}
              >
                <option value="" disabled>
                  Kies…
                </option>
                {opties.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          );
        }
        return (
          <div key={k} {...gemeenschappelijk} className={cn(basis, "p-0")}>
            <input
              autoFocus
              aria-label={`${KOLOMMEN.find((x) => x.key === k)!.label} van ${rij.waarden.naam || "nieuwe rij"}`}
              aria-invalid={fout ? true : undefined}
              inputMode={NUMERIEK.includes(k) ? "decimal" : "text"}
              value={p.bewerking.tekst}
              onFocus={(e) => (p.bewerking?.nieuw ? e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length) : e.currentTarget.select())}
              onChange={(e) => p.onBewerkTekst(e.target.value)}
              onBlur={() => p.onCommit("blijf")}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  e.preventDefault();
                  p.onCommit(e.shiftKey ? "blijf" : "omlaag");
                } else if (e.key === "Tab") {
                  e.preventDefault();
                  p.onCommit(e.shiftKey ? "links" : "rechts");
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  p.onAnnuleer();
                }
              }}
              className={cn("h-full w-full min-w-0 bg-background px-2 text-base outline-none sm:text-sm", rechts && "text-right tabular-nums")}
            />
          </div>
        );
      }

      const getoond = fout ? fout.tekst : isKop && (k === "type" || k === "btw") ? "" : toonWaarde(k, waarde);
      return (
        <div key={k} {...gemeenschappelijk} className={cn(basis, sticky && "gap-2")} data-leeg={getoond === "" ? "" : undefined}>
          {sticky && rij.soort === "onderdeel" && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={rij.ingeklapt ? `Klap ${waarde} uit` : `Klap ${waarde} in`}
              aria-expanded={!rij.ingeklapt}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => p.onInklappen(rij)}
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-secondary"
            >
              {rij.ingeklapt ? <ChevronRight className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
            </button>
          )}
          {sticky && rij.soort !== "onderdeel" && p.kanSleep && (
            <span
              draggable
              aria-hidden="true"
              data-sleep={rij.key}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", rij.key);
                setSleep({ van: rij.key, over: null });
              }}
              onDragEnd={() => setSleep(null)}
              className="flex h-6 w-4 shrink-0 cursor-grab items-center text-muted-foreground"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          )}
          {sticky && p.kaart && rij.soort !== "onderdeel" ? (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className={cn("truncate", fout && "font-medium text-destructive")}>{getoond}</span>
              <span className="truncate text-xs text-muted-foreground">{[!rij.actief ? "Verborgen voor klanten" : null, rij.waarden.type !== "Materiaal" ? rij.waarden.type : null, rij.waarden.eenheid].filter(Boolean).join(" · ")}</span>
            </span>
          ) : k === "prijs" && rij.prijsOntbreekt && !fout && rij.soort !== "onderdeel" ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-destructive" title="Prijs ontbreekt">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" aria-hidden="true" />
              {getoond || "Ontbreekt"}
              <span className="sr-only"> (prijs ontbreekt)</span>
            </span>
          ) : (
            <span className={cn("min-w-0", !(rij.soort === "onderdeel" && k === "prijs") && "truncate", rij.soort === "onderdeel" && k === "naam" && "font-semibold", rij.soort === "onderdeel" && k === "prijs" && "overflow-visible whitespace-nowrap text-xs font-normal text-muted-foreground", fout && "font-medium text-destructive")}>{getoond}</span>
          )}
          {sticky && rij.soort === "onderdeel" && <span className="shrink-0 text-xs font-normal text-muted-foreground">{rij.aantal} {rij.aantal === 1 ? "regel" : "regels"}</span>}
          {sticky && !rij.actief && !p.kaart && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">Verborgen voor klanten</span>}
        </div>
      );
    },
    [p]
  );

  const zichtbaar = rijen.slice(van, tot);

  return (
    <div
      ref={schermRef}
      data-tabel-raster
      onScroll={(e) => setVenster({ top: e.currentTarget.scrollTop, hoogte: e.currentTarget.clientHeight })}
      className="relative min-h-0 flex-1 overflow-auto overscroll-contain rounded-md border border-border/70 bg-background"
    >
      <div role="grid" aria-label="Onderdelen, materialen en extra opties" aria-rowcount={rijen.length + 1} aria-colcount={kolommen.length + 2} aria-multiselectable="true" style={{ minWidth: Math.max(minBreedte, 0), width: "100%" }}>
        <div role="row" aria-rowindex={1} className="grid" style={{ gridTemplateColumns: rasterKolommen }}>
          <div role="columnheader" className={cn(kopStijl, "sticky left-0 z-30 justify-center px-0")}>
            <Checkbox checked={alleGeselecteerd} onCheckedChange={p.onToggleAlles} aria-label="Selecteer alle zichtbare rijen" />
          </div>
          {kolommen.map((k, i) => {
            const def = KOLOMMEN.find((x) => x.key === k)!;
            const sticky = i === 0;
            return (
              <div key={k} role="columnheader" aria-sort={sorteerRicht(k)} className={cn(kopStijl, NUMERIEK.includes(k) || k === "btw" ? "justify-end" : "", sticky && "sticky z-30")} style={sticky ? { left: SELECTIE_BREEDTE } : undefined}>
                <button type="button" onClick={() => p.onSorteer(k)} className="flex min-h-8 min-w-0 cursor-pointer items-center gap-1 rounded px-1 hover:bg-secondary" aria-label={`Sorteer op ${def.label.toLowerCase()}`}>
                  <span className="truncate">{p.kaart && k === "actief" ? "Aan" : def.label}</span>
                  {p.sorteer?.kolom === k && (p.sorteer.richting === "oplopend" ? <ChevronUp className="h-3 w-3" aria-hidden="true" /> : <ChevronDown className="h-3 w-3" aria-hidden="true" />)}
                </button>
              </div>
            );
          })}
          <div role="columnheader" className={kopStijl}>
            <span className="sr-only">Acties</span>
          </div>
        </div>

        <div className="relative" style={{ height: rijen.length * RIJ_HOOGTE }}>
          {zichtbaar.map((rij, i) => {
            const rijIndex = van + i;
            const geselecteerd = p.selectie.has(rij.key);
            const isGroep = rij.soort === "groep";
            const dropBoven = sleep && sleep.over === rij.key && sleep.van !== rij.key;
            return (
              <div
                key={rij.key}
                role="row"
                aria-rowindex={rijIndex + 2}
                aria-selected={geselecteerd || undefined}
                aria-expanded={rij.soort === "onderdeel" || isGroep ? !rij.ingeklapt : undefined}
                aria-level={rij.diepte + 1}
                data-rij={rij.key}
                data-soort={rij.soort}
                onDragOver={(e) => {
                  if (!sleep || isGroep || rij.soort === "onderdeel") return;
                  e.preventDefault();
                  if (sleep.over !== rij.key) setSleep({ ...sleep, over: rij.key });
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (sleep && rij.index !== undefined && sleep.over === rij.key) {
                    const bron = rijen.find((r) => r.key === sleep.van);
                    if (bron && bron.productId === rij.productId && bron.soort === rij.soort) p.onVerplaats(bron, rij.index);
                  }
                  setSleep(null);
                }}
                className={cn(
                  "group/rij absolute left-0 right-0 grid",
                  geselecteerd ? "bg-primary/5" : rij.soort === "onderdeel" ? "bg-muted/60" : "bg-background even:bg-muted/20 hover:bg-muted/40",
                  !rij.actief && !isGroep && "opacity-60",
                  isGroep && "bg-muted/40",
                  dropBoven && "shadow-[inset_0_2px_0_0_var(--color-primary)]"
                )}
                style={{ top: rijIndex * RIJ_HOOGTE, height: RIJ_HOOGTE, gridTemplateColumns: rasterKolommen }}
              >
                <div role="gridcell" className="sticky left-0 z-10 flex items-center justify-center border-b border-border/40 bg-inherit" style={{ backgroundColor: "inherit" }}>
                  {isGroep ? (
                    <Checkbox
                      aria-label={`Selecteer alle rijen in ${rij.waarden.naam}`}
                      checked={false}
                      onCheckedChange={() => p.onToggleGroep(rij)}
                    />
                  ) : (
                    <Checkbox
                      aria-label={`Selecteer ${rij.waarden.naam || "rij"}`}
                      checked={geselecteerd}
                      onClick={(e) => p.onToggleSelectie(rijIndex, e.shiftKey)}
                      onCheckedChange={() => {}}
                    />
                  )}
                </div>
                {isGroep ? (
                  <div role="gridcell" className="col-span-full flex items-center gap-2 border-b border-border/60 px-2 pl-10 text-sm font-semibold text-foreground" style={{ gridColumn: `2 / span ${kolommen.length + 1}`, position: "sticky", left: SELECTIE_BREEDTE, width: NAAM_MIN + 200 }}>
                    <button
                      type="button"
                      aria-expanded={!rij.ingeklapt}
                      aria-label={rij.ingeklapt ? `Klap ${rij.waarden.naam} uit` : `Klap ${rij.waarden.naam} in`}
                      onClick={() => p.onInklappen(rij)}
                      className="flex h-7 cursor-pointer items-center gap-1 rounded px-1 hover:bg-secondary"
                    >
                      {rij.ingeklapt ? <ChevronRight className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
                      {rij.waarden.naam} <span className="font-normal text-muted-foreground">({rij.aantal})</span>
                    </button>
                    <button type="button" onClick={() => p.onVoegToe(rij)} className="h-7 cursor-pointer rounded border border-dashed border-input px-2 text-xs font-semibold hover:bg-secondary">
                      + {rij.groep === "materialen" ? "Materiaal" : "Extra optie"}
                    </button>
                  </div>
                ) : (
                  kolommen.map((k, ki) => renderCel(rij, rijIndex, k, ki))
                )}
                {!isGroep ? (
                  <div role="gridcell" className="flex items-center justify-center border-b border-border/60">
                    <DropdownMenu ariaLabel={`Meer acties voor ${rij.waarden.naam || "rij"}`} items={p.menuVoor(rij)} trigger={<MoreHorizontal />} className="h-8 w-8" />
                  </div>
                ) : (
                  <div />
                )}
              </div>
            );
          })}
        </div>
      </div>
      {rijen.length === 0 && <p role="status" className="p-6 text-center text-sm text-muted-foreground">Geen rijen gevonden. Pas je zoekopdracht of filters aan.</p>}
    </div>
  );
}
