"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { cn } from "@/app/lib/cn";
import { Field } from "@/app/components/ui/field";
import { Sheet } from "@/app/components/ui/sheet";
import { UnitInput } from "@/app/components/ui/unit-input";
import { useEditorRepository } from "./editor/repository";
import { arbeidTariefVoorStapEenheid } from "@/app/lib/calculate";
import { STAP_WOORD } from "@/app/lib/werkzaamheid";
import type { UrenConfig } from "@/app/lib/werktempo";
import type { CostSettings } from "@/app/generated/prisma/client";
import { OpslaanStatus } from "./producten/editor/opslaan-status";
import { autosaveVangnet, useAutosave } from "./producten/editor/use-autosave";
import { parseGetal } from "@/app/lib/sjablonen";

// De tarieven van deze rekentool (al opgelost met de bedrijfsstandaarden),
// gedeeld door het overzicht, de wizard en het bewerkscherm, zodat een
// wijziging via "Mijn tarieven" overal direct doorwerkt in de berekeningen.
type Ctx = {
  toolId: string;
  // Met de uren-definities van de hovenier (ontbreken ze, zoals bij een gast, dan gelden 4 en 8 uur).
  costSettings: CostSettings & Partial<UrenConfig>;
  tarief: number;
  openTarieven: () => void;
};

const TarievenContext = createContext<Ctx | null>(null);

export function useTarieven() {
  const ctx = useContext(TarievenContext);
  if (!ctx) throw new Error("useTarieven() moet binnen <TarievenProvider> gebruikt worden.");
  return ctx;
}

export function TarievenProvider({
  toolId,
  costSettings: initieel,
  children,
}: {
  toolId: string;
  costSettings: CostSettings & Partial<UrenConfig>;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [costSettings, setCostSettings] = useState(initieel);
  const [open, setOpen] = useState(false);

  const tarief = arbeidTariefVoorStapEenheid(costSettings, costSettings.arbeidStapEenheid);
  const openTarieven = useCallback(() => setOpen(true), []);

  const waarde = useMemo(
    () => ({ toolId, costSettings, tarief, openTarieven }),
    [toolId, costSettings, tarief, openTarieven]
  );

  return (
    <TarievenContext.Provider value={waarde}>
      {children}
      <TarievenSheet
        // Remount bij openen zodat het formulier altijd de actuele waarden toont.
        key={open ? "open" : "dicht"}
        open={open}
        onClose={() => setOpen(false)}
        toolId={toolId}
        costSettings={costSettings}
        tarief={tarief}
        onOpgeslagen={(t) => {
          // Het scherm blijft open: elke wijziging wordt automatisch opgeslagen en werkt meteen door in de rekentool.
          setCostSettings((c) => ({ ...c, ...t }));
          router.refresh();
        }}
      />
    </TarievenContext.Provider>
  );
}

export function TarievenKnop({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { openTarieven } = useTarieven();
  return (
    <Button
      type="button"
      variant="outline"
      onClick={openTarieven}
      aria-label="Mijn tarieven"
      className={cn("h-11 border-[1.5px] border-input", compact && "w-11 px-0 sm:w-auto sm:px-4", className)}
    >
      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
      <span className={cn(compact && "sr-only sm:not-sr-only")}>Mijn tarieven</span>
    </Button>
  );
}

function TarievenSheet({
  open,
  onClose,
  toolId,
  costSettings,
  tarief,
  onOpgeslagen,
}: {
  open: boolean;
  onClose: () => void;
  toolId: string;
  costSettings: CostSettings;
  tarief: number;
  onOpgeslagen: (t: Partial<CostSettings>) => void;
}) {
  const repo = useEditorRepository();
  const stap = STAP_WOORD[costSettings.arbeidStapEenheid];
  const [tariefTekst, setTariefTekst] = useState(String(tarief));
  const [voorrij, setVoorrij] = useState(String(costSettings.voorrijTarief));
  const [transport, setTransport] = useState(String(costSettings.transportTarief));
  // Een bedrag dat leeg of negatief is wordt niet opgeslagen: het vorige bedrag blijft staan.
  const veldFout = (t: string) => {
    const n = parseGetal(t, NaN);
    return t.trim() === "" || Number.isNaN(n) || n < 0 ? "Vul een bedrag in (0 mag ook). Tot dan blijft het vorige bedrag staan." : undefined;
  };
  const fouten = { tarief: veldFout(tariefTekst), voorrij: veldFout(voorrij), transport: veldFout(transport) };
  const geldig = !fouten.tarief && !fouten.voorrij && !fouten.transport;
  const autosave = useAutosave(
    JSON.stringify({ tarief: tariefTekst, voorrij, transport }),
    async (w) => {
      const r = await repo.slaTarievenOp(toolId, JSON.parse(w));
      if (!r.ok) return { ok: false, error: r.error };
      const { arbeidTariefUur, arbeidTariefDagdeel, arbeidTariefDag, voorrijTarief, transportTarief } = r.tarieven;
      onOpgeslagen({ arbeidTariefUur, arbeidTariefDagdeel, arbeidTariefDag, voorrijTarief, transportTarief });
      return { ok: true };
    },
    { uitgeschakeld: !geldig }
  );

  const werk = { dagdeel: "een ochtend of middag", dag: "een dag", uur: "een uur" }[stap.enkelvoud];

  return (
    <Sheet open={open} onClose={onClose} title="Mijn tarieven" description="Eén keer instellen, geldt voor al je onderdelen.">
      <div className="flex flex-col gap-4" onBlurCapture={autosaveVangnet.onBlurCapture}>
        <Field
          label={`Tarief per ${stap.enkelvoud}`}
          htmlFor="tarief-arbeid"
          error={fouten.tarief}
          hint={`Wat je de klant rekent voor ${werk} werk, inclusief marge.`}
        >
          <UnitInput id="tarief-arbeid" prefix="€" value={tariefTekst} onChange={(e) => setTariefTekst(e.target.value)} aria-invalid={fouten.tarief ? true : undefined} />
        </Field>
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
          <Field label="Voorrijkosten" htmlFor="tarief-voorrij" error={fouten.voorrij} hint="Wordt per onderdeel gerekend dat je klant kiest.">
            <UnitInput id="tarief-voorrij" prefix="€" value={voorrij} onChange={(e) => setVoorrij(e.target.value)} aria-invalid={fouten.voorrij ? true : undefined} />
          </Field>
          <Field label="Transport" htmlFor="tarief-transport" error={fouten.transport} hint="Wordt per onderdeel gerekend dat je klant kiest.">
            <UnitInput id="tarief-transport" prefix="€" value={transport} onChange={(e) => setTransport(e.target.value)} aria-invalid={fouten.transport ? true : undefined} />
          </Field>
        </div>
        <div aria-live="polite">
          <OpslaanStatus status={autosave.status} ongeldig={!geldig} fout={autosave.fout} onOpnieuw={autosave.opnieuw} />
        </div>
      </div>
    </Sheet>
  );
}
