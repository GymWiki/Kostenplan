"use client";

import { ArrowLeft, ChevronRight, ClipboardCheck, FileText, LayoutGrid, ListChecks, Palette, Settings2, Tag, type LucideIcon } from "lucide-react";
import { Badge } from "@/app/components/shadcn/badge";
import { cn } from "@/app/lib/cn";

// De zes secties van het bewerkpaneel. "Onderdelen" omvat ook één onderdeel bewerken en een onderdeel toevoegen.
export type Sectie = "algemeen" | "checklist" | "weergave" | "onderdelen" | "prijzen" | "uiterlijk";

export const SECTIES: { id: Sectie; label: string; paneel: string }[] = [
  { id: "algemeen", label: "Algemeen", paneel: "algemeen" },
  { id: "checklist", label: "Checklist", paneel: "checklist" },
  { id: "weergave", label: "Weergave", paneel: "weergave" },
  { id: "onderdelen", label: "Onderdelen", paneel: "start" },
  { id: "prijzen", label: "Prijzen", paneel: "prijzen" },
  { id: "uiterlijk", label: "Uiterlijk", paneel: "uiterlijk" },
];

// Het hoofdmenu is de startweergave van het paneel (geen ?sectie= of ?paneel= in de URL).
export const MENU = "menu";

// Bij welke sectie hoort een paneel? Panelen buiten de secties (website, resultaat, aanvraag, account…) horen bij geen sectie.
export function sectieVanPaneel(paneel: string): Sectie | null {
  if (paneel === "start" || paneel === "toevoegen" || paneel.startsWith("werkzaamheid:")) return "onderdelen";
  return SECTIES.some((s) => s.id === paneel && s.paneel === paneel) ? (paneel as Sectie) : null;
}

export const paneelVanSectie = (s: Sectie): string => SECTIES.find((x) => x.id === s)!.paneel;

export function parseSectie(waarde: string | null | undefined): Sectie | null {
  return SECTIES.find((s) => s.id === waarde)?.id ?? null;
}

type MenuItem = { paneel: string; label: string; icoon: LucideIcon; uitleg: string };

// Alle pagina's van het hoofdmenu. Resultaat en Aanvraagformulier zijn geen sectie in de URL (?paneel=…) maar wel een knop in het menu.
const MENU_ITEMS: MenuItem[] = [
  { paneel: "algemeen", label: "Algemeen", icoon: Settings2, uitleg: "Naam en werkgebied" },
  { paneel: "checklist", label: "Checklist", icoon: ListChecks, uitleg: "Voor je live gaat" },
  { paneel: "weergave", label: "Weergave", icoon: LayoutGrid, uitleg: "Hoe je klant kiest" },
  { paneel: "start", label: "Onderdelen", icoon: ClipboardCheck, uitleg: "Wat je klant kan kiezen" },
  { paneel: "prijzen", label: "Prijzen", icoon: Tag, uitleg: "Hoe prijzen getoond worden" },
  { paneel: "uiterlijk", label: "Uiterlijk", icoon: Palette, uitleg: "Logo, kleuren en kop" },
  { paneel: "resultaat", label: "Resultaat", icoon: FileText, uitleg: "Wat je klant na de berekening ziet" },
  { paneel: "aanvraag", label: "Aanvraagformulier", icoon: FileText, uitleg: "Velden en bedanktekst" },
];

// Hoofdmenu: de secties als knoppen onder elkaar. `status` toont rechts een korte tekst per paneel (bijv. "3 van 3").
export function SectieMenu({
  onKies,
  status,
  open,
  zonderAanvraagEnResultaat,
  className,
}: {
  onKies: (paneel: string) => void;
  status?: Record<string, string>;
  open: number;
  zonderAanvraagEnResultaat?: boolean;
  className?: string;
}) {
  const items = zonderAanvraagEnResultaat ? MENU_ITEMS.filter((i) => i.paneel !== "resultaat" && i.paneel !== "aanvraag") : MENU_ITEMS;
  return (
    <nav aria-label="Onderdelen van de rekentool aanpassen" className={className}>
      <ul className="flex flex-col gap-2 md:gap-1.5">
        {items.map((m) => {
          const Icoon = m.icoon;
          return (
            <li key={m.paneel}>
              <button
                type="button"
                onClick={() => onKies(m.paneel)}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-2 text-left md:min-h-12 md:gap-2.5 md:px-3 md:py-1.5 hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary md:h-8 md:w-8">
                  <Icoon className="h-5 w-5 md:h-4 md:w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold text-foreground md:text-sm">{m.label}</span>
                  <span className="block truncate text-sm text-muted-foreground md:text-xs">{m.uitleg}</span>
                </span>
                {m.paneel === "checklist" && open > 0 && (
                  <Badge variant="warning" className="h-5 min-w-5 shrink-0 justify-center px-1.5" aria-label={`${open} ${open === 1 ? "punt" : "punten"} open`}>
                    {open}
                  </Badge>
                )}
                {status?.[m.paneel] && <span className="shrink-0 text-sm text-muted-foreground">{status[m.paneel]}</span>}
                <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// Kop van een pagina: "← Terug" naar het hoofdmenu en de naam van de sectie.
export function PaneelKop({ titel, onTerug, terugLabel = "Terug" }: { titel: string; onTerug: () => void; terugLabel?: string }) {
  return (
    <div className={cn("flex flex-col gap-1")}>
      <button
        type="button"
        onClick={onTerug}
        className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-1 rounded-md pr-2 text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {terugLabel}
      </button>
      <h2 className="text-xl font-bold text-foreground">{titel}</h2>
    </div>
  );
}
