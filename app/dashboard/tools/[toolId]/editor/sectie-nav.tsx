"use client";

import { Badge } from "@/app/components/shadcn/badge";
import { cn } from "@/app/lib/cn";

// De zes secties van het bewerkpaneel. Eén is actief; "Onderdelen" omvat ook één onderdeel bewerken en een onderdeel toevoegen.
export type Sectie = "algemeen" | "checklist" | "weergave" | "onderdelen" | "prijzen" | "uiterlijk";

export const SECTIES: { id: Sectie; label: string; paneel: string }[] = [
  { id: "algemeen", label: "Algemeen", paneel: "algemeen" },
  { id: "checklist", label: "Checklist", paneel: "checklist" },
  { id: "weergave", label: "Weergave", paneel: "weergave" },
  { id: "onderdelen", label: "Onderdelen", paneel: "start" },
  { id: "prijzen", label: "Prijzen", paneel: "prijzen" },
  { id: "uiterlijk", label: "Uiterlijk", paneel: "uiterlijk" },
];

// Bij welke sectie hoort een paneel? Panelen buiten de secties (website, resultaat, aanvraag, account…) horen bij geen sectie.
export function sectieVanPaneel(paneel: string): Sectie | null {
  if (paneel === "start" || paneel === "toevoegen" || paneel.startsWith("werkzaamheid:")) return "onderdelen";
  return SECTIES.some((s) => s.id === paneel && s.paneel === paneel) ? (paneel as Sectie) : null;
}

export const paneelVanSectie = (s: Sectie): string => SECTIES.find((x) => x.id === s)!.paneel;

export function parseSectie(waarde: string | null | undefined): Sectie | null {
  return SECTIES.find((s) => s.id === waarde)?.id ?? null;
}

// Compacte navigatie bovenaan het paneel. `open` = aantal openstaande punten van de checklist (badge).
export function SectieNav({ actief, onKies, open, className }: { actief: Sectie | null; onKies: (s: Sectie) => void; open: number; className?: string }) {
  return (
    <nav aria-label="Onderdelen van de rekentool aanpassen" className={cn("-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1", className)}>
      <ul className="flex w-max min-w-full gap-1 rounded-lg bg-muted p-1">
        {SECTIES.map((s) => {
          const aan = actief === s.id;
          return (
            <li key={s.id} className="flex-1">
              <button
                type="button"
                aria-current={aan ? "page" : undefined}
                onClick={() => onKies(s.id)}
                className={cn(
                  "flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  aan ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {s.label}
                {s.id === "checklist" && open > 0 && (
                  <Badge variant="warning" className="h-5 min-w-5 justify-center px-1.5" aria-label={`${open} ${open === 1 ? "punt" : "punten"} open`}>
                    {open}
                  </Badge>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
