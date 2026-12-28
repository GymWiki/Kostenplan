"use client";

import { useState } from "react";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { Label } from "@/app/components/shadcn/label";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/app/components/shadcn/dialog";
import { METHODE_OPTIES } from "@/app/lib/werkzaamheid";
import { parseGetal } from "@/app/lib/getal";
import { KOLOMMEN, type Kolom } from "@/app/lib/tabel/model";
import { nieuwePrijs, type BulkOp, type PrijsOp } from "@/app/lib/tabel/bulk";
import type { ImportPlan, PlakPlan } from "@/app/lib/tabel/plak";
import { toonWaarde } from "./tabel-grid";

export type BulkDialoogSoort = "prijs" | "eenheid" | "verplaats";

const euro = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" });
const PRIJS_MODI = [
  { waarde: "procent", label: "Met een percentage (bijvoorbeeld 10 of -5)" },
  { waarde: "bedrag", label: "Met een bedrag erbij of eraf (bijvoorbeeld 2,50 of -1)" },
  { waarde: "zet", label: "Op een vast bedrag zetten" },
  { waarde: "afronden", label: "Afronden op" },
] as const;

export function BulkDialoog(p: {
  soort: BulkDialoogSoort | null;
  onClose: () => void;
  aantal: number;
  voorbeeld: { naam: string; prijs: string }[];
  onderdelen: { id: string; naam: string }[];
  extraEenheden: string[];
  onPrijs: (op: BulkOp, label: string) => void;
  onEenheid: (tekst: string) => void;
  onVerplaats: (naarId: string) => void;
}) {
  return (
    <Dialog open={p.soort !== null} onOpenChange={(aan) => !aan && p.onClose()}>
      <DialogContent className="sm:max-w-md">
        {p.soort === "prijs" && <PrijsFormulier {...p} />}
        {p.soort === "eenheid" && <EenheidFormulier {...p} />}
        {p.soort === "verplaats" && <VerplaatsFormulier {...p} />}
      </DialogContent>
    </Dialog>
  );
}

function PrijsFormulier({ aantal, voorbeeld, onPrijs, onClose }: Parameters<typeof BulkDialoog>[0]) {
  const [modus, setModus] = useState<(typeof PRIJS_MODI)[number]["waarde"]>("procent");
  const [waarde, setWaarde] = useState("");
  const [stap, setStap] = useState("0,5");
  const invoer = modus === "afronden" ? stap : waarde;
  const getal = parseGetal(invoer, { soort: "getal", negatief: modus !== "zet" && modus !== "afronden" });
  const op: PrijsOp | null = !getal.ok
    ? null
    : modus === "procent"
      ? { soort: "prijsProcent", procent: getal.waarde }
      : modus === "bedrag"
        ? { soort: "prijsBedrag", bedrag: getal.waarde }
        : modus === "zet"
          ? { soort: "prijsZet", bedrag: getal.waarde }
          : { soort: "afronden", stap: getal.waarde };
  const label = op?.soort === "prijsProcent" ? `Prijs ${op.procent >= 0 ? "+" : ""}${op.procent}%` : op?.soort === "prijsBedrag" ? "Prijs aangepast met een bedrag" : op?.soort === "prijsZet" ? "Prijs gezet" : "Prijs afgerond";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (op) onPrijs(op, label);
      }}
      className="flex flex-col gap-3"
    >
      <DialogHeader>
        <DialogTitle>Prijs aanpassen</DialogTitle>
        <DialogDescription>Voor {aantal} geselecteerde {aantal === 1 ? "rij" : "rijen"}. Onderdelen worden overgeslagen. Je kunt dit met Ctrl+Z ongedaan maken.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bulk-modus">Hoe wil je de prijs aanpassen?</Label>
        <NativeSelect id="bulk-modus" value={modus} onChange={(e) => setModus(e.target.value as typeof modus)} className="h-11">
          {PRIJS_MODI.map((m) => (
            <option key={m.waarde} value={m.waarde}>
              {m.label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bulk-waarde">{modus === "procent" ? "Percentage" : modus === "afronden" ? "Afronden op een veelvoud van (in euro)" : "Bedrag in euro"}</Label>
        {modus === "afronden" ? (
          <NativeSelect id="bulk-waarde" value={stap} onChange={(e) => setStap(e.target.value)} className="h-11">
            {["0,05", "0,1", "0,5", "1", "5"].map((s) => (
              <option key={s} value={s}>
                {euro.format(Number(s.replace(",", ".")))}
              </option>
            ))}
          </NativeSelect>
        ) : (
          <Input id="bulk-waarde" inputMode="decimal" autoFocus value={waarde} onChange={(e) => setWaarde(e.target.value)} aria-invalid={waarde !== "" && !getal.ok ? true : undefined} className="h-11 text-base" placeholder={modus === "procent" ? "10" : "2,50"} />
        )}
        {waarde !== "" && !getal.ok && modus !== "afronden" && <p className="text-sm text-destructive">{getal.fout}</p>}
      </div>
      {op && voorbeeld.length > 0 && (
        <ul className="rounded-md bg-muted px-3 py-2 text-sm" aria-label="Voorbeeld">
          {voorbeeld.map((v, i) => {
            const huidig = parseGetal(v.prijs, { soort: "bedrag" });
            return (
              <li key={i} className="flex justify-between gap-2">
                <span className="truncate">{v.naam}</span>
                <span className="tabular-nums">{huidig.ok ? `${euro.format(huidig.waarde)} → ${euro.format(nieuwePrijs(op, huidig.waarde))}` : "geen prijs"}</span>
              </li>
            );
          })}
        </ul>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Annuleren
        </Button>
        <Button type="submit" disabled={!op}>
          Toepassen
        </Button>
      </DialogFooter>
    </form>
  );
}

function EenheidFormulier({ aantal, extraEenheden, onEenheid, onClose }: Parameters<typeof BulkDialoog>[0]) {
  const opties = ["per stuk", "per eenheid", ...extraEenheden.filter((e) => e !== "per stuk" && e !== "per eenheid")].slice(0, 2).concat(METHODE_OPTIES.map((m) => m.label));
  const [tekst, setTekst] = useState(opties[0]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onEenheid(tekst);
      }}
      className="flex flex-col gap-3"
    >
      <DialogHeader>
        <DialogTitle>Eenheid aanpassen</DialogTitle>
        <DialogDescription>
          Voor {aantal} geselecteerde {aantal === 1 ? "rij" : "rijen"}. “Per stuk” en “per eenheid” gelden voor extra opties, de andere keuzes voor onderdelen. Rijen waar de keuze niet bij past worden overgeslagen.
        </DialogDescription>
      </DialogHeader>
      <Label htmlFor="bulk-eenheid">Nieuwe eenheid</Label>
      <NativeSelect id="bulk-eenheid" value={tekst} onChange={(e) => setTekst(e.target.value)} className="h-11">
        {opties.map((o) => (
          <option key={o} value={o}>
            {o === "per eenheid" ? "Per eenheid van het onderdeel (bijvoorbeeld per m²)" : o}
          </option>
        ))}
      </NativeSelect>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Annuleren
        </Button>
        <Button type="submit">Toepassen</Button>
      </DialogFooter>
    </form>
  );
}

function VerplaatsFormulier({ aantal, onderdelen, onVerplaats, onClose }: Parameters<typeof BulkDialoog>[0]) {
  const [naar, setNaar] = useState(onderdelen[0]?.id ?? "");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (naar) onVerplaats(naar);
      }}
      className="flex flex-col gap-3"
    >
      <DialogHeader>
        <DialogTitle>Verplaatsen naar een ander onderdeel</DialogTitle>
        <DialogDescription>
          {aantal} geselecteerde {aantal === 1 ? "rij" : "rijen"} komen onderaan het gekozen onderdeel. Een bandbreedte wordt een vaste prijs (het midden) als het andere onderdeel geen bandbreedte gebruikt. Een onderdeel houdt altijd minstens één materiaal.
        </DialogDescription>
      </DialogHeader>
      <Label htmlFor="bulk-naar">Naar onderdeel</Label>
      <NativeSelect id="bulk-naar" value={naar} onChange={(e) => setNaar(e.target.value)} className="h-11">
        {onderdelen.map((o) => (
          <option key={o.id} value={o.id}>
            {o.naam}
          </option>
        ))}
      </NativeSelect>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Annuleren
        </Button>
        <Button type="submit" disabled={!naar}>
          Verplaatsen
        </Button>
      </DialogFooter>
    </form>
  );
}

// --- Plakken: preview als het niet eenduidig is

export function PlakDialoog({ plan, onClose, onToepassen }: { plan: { plan: PlakPlan; fouten: { melding: string; tekst: string; kolom: Kolom; rij: string }[] } | null; onClose: () => void; onToepassen: () => void }) {
  const goed = plan ? plan.plan.edits.length - plan.fouten.length : 0;
  return (
    <Dialog open={plan !== null} onOpenChange={(aan) => !aan && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Plakken controleren</DialogTitle>
          <DialogDescription>
            {plan?.plan.ambigu ? "Het geplakte blok past niet precies op de tabel. " : ""}
            {goed} {goed === 1 ? "cel wordt" : "cellen worden"} aangepast
            {plan && plan.fouten.length > 0 ? `, ${plan.fouten.length} ${plan.fouten.length === 1 ? "cel is" : "cellen zijn"} ongeldig en worden overgeslagen` : ""}
            {plan && plan.plan.overgeslagen > 0 ? `, ${plan.plan.overgeslagen} ${plan.plan.overgeslagen === 1 ? "cel past" : "cellen passen"} nergens` : ""}.
          </DialogDescription>
        </DialogHeader>
        {plan && plan.fouten.length > 0 && (
          <ul className="max-h-48 overflow-auto rounded-md border border-destructive/40 bg-destructive/5 p-2 text-sm" aria-label="Ongeldige cellen">
            {plan.fouten.slice(0, 30).map((f, i) => (
              <li key={i} className="py-0.5">
                <strong>{f.rij || "Rij"}</strong> · {KOLOMMEN.find((k) => k.key === f.kolom)!.label}: “{toonWaarde(f.kolom, f.tekst)}” — {f.melding}
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Annuleren
          </Button>
          <Button type="button" disabled={goed === 0} onClick={onToepassen}>
            {goed} {goed === 1 ? "cel" : "cellen"} plakken
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// --- Import: nieuw / gewijzigd / fouten vooraf

export function ImportDialoog({ data, onClose, onToepassen }: { data: { plan: ImportPlan; bestand: string } | null; onClose: () => void; onToepassen: () => void }) {
  const plan = data?.plan;
  const n = (plan?.nieuw.length ?? 0) + (plan?.gewijzigd.length ?? 0);
  return (
    <Dialog open={data !== null} onOpenChange={(aan) => !aan && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import controleren</DialogTitle>
          <DialogDescription>
            {data?.bestand}: {plan?.nieuw.length ?? 0} nieuw, {plan?.gewijzigd.length ?? 0} gewijzigd, {plan?.ongewijzigd ?? 0} ongewijzigd, {plan?.fouten.length ?? 0} met een fout. Er wordt niets verwijderd. Nog niets is toegepast.
          </DialogDescription>
        </DialogHeader>
        <div className="grid max-h-[50vh] gap-3 overflow-auto sm:grid-cols-2">
          {plan && plan.nieuw.length > 0 && (
            <section aria-label="Nieuwe rijen">
              <h3 className="mb-1 text-sm font-semibold">Nieuw ({plan.nieuw.length})</h3>
              <ul className="text-sm">
                {plan.nieuw.slice(0, 50).map((r) => (
                  <li key={r.regel}>
                    {r.naam} <span className="text-muted-foreground">in {r.onderdeel}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plan && plan.gewijzigd.length > 0 && (
            <section aria-label="Gewijzigde rijen">
              <h3 className="mb-1 text-sm font-semibold">Gewijzigd ({plan.gewijzigd.length})</h3>
              <ul className="text-sm">
                {plan.gewijzigd.slice(0, 50).map((r) => (
                  <li key={r.regel}>
                    {r.naam} <span className="text-muted-foreground">({r.velden.join(", ")})</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plan && plan.fouten.length > 0 && (
            <section aria-label="Fouten" className="sm:col-span-2">
              <h3 className="mb-1 text-sm font-semibold text-destructive">Fouten ({plan.fouten.length}) — deze regels worden overgeslagen</h3>
              <ul className="text-sm">
                {plan.fouten.slice(0, 50).map((f, i) => (
                  <li key={i}>
                    Regel {f.regel}: {f.melding}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Annuleren
          </Button>
          <Button type="button" disabled={n === 0} onClick={onToepassen}>
            {n} {n === 1 ? "regel" : "regels"} toepassen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
