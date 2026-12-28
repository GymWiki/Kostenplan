"use client";

import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/app/components/shadcn/dialog";
import { GAST_TOOL_ID } from "@/app/lib/draft-editor";
import { formatCurrency } from "@/app/lib/format";

// Voorbeeldregels met testgegevens: er wordt niets van deze klant opgeslagen of verstuurd.
const VOORBEELD_REGELS = [
  { omschrijving: "Terras 5 × 4 m, gebakken klinkers", bedrag: 1620 },
  { omschrijving: "Opsluitbanden, 18 m", bedrag: 270 },
  { omschrijving: "Afvoer oude tegels", bedrag: 140 },
];

// "Bewaar als PDF". In een echte rekentool opent dit het afdrukvenster van de browser. In de demo en de proefversie (zonder
// account) laat het eerst zien hoe de PDF eruitziet; opslaan kan pas met een gratis account.
export function BewaarAlsPdf({ toolId, bedrijfsnaam, className, onAfdrukken }: { toolId: string; bedrijfsnaam: string; className?: string; onAfdrukken?: () => void }) {
  const [open, setOpen] = useState(false);
  const demo = toolId === GAST_TOOL_ID;
  const totaal = VOORBEELD_REGELS.reduce((s, r) => s + r.bedrag, 0);
  return (
    <>
      <Button type="button" variant="ghost" size="lg" className={className} onClick={() => (demo ? setOpen(true) : onAfdrukken ? onAfdrukken() : window.print())}>
        <Download className="h-4 w-4" aria-hidden="true" />
        Bewaar als PDF
      </Button>
      {demo && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Zo ziet je PDF eruit</DialogTitle>
              <DialogDescription>Dit is een voorbeeld met testgegevens.</DialogDescription>
            </DialogHeader>
            <div className="rounded-md border border-border bg-white p-4 text-sm text-neutral-900 shadow-sm" aria-label="Voorbeeld van een PDF">
              <p className="text-base font-bold">{bedrijfsnaam || "Jouw bedrijf"}</p>
              <p className="mt-3 font-semibold">Prijsindicatie</p>
              <p className="text-neutral-600">Test Klant · test@example.com</p>
              <table className="mt-3 w-full tabular-nums">
                <tbody>
                  {VOORBEELD_REGELS.map((r) => (
                    <tr key={r.omschrijving} className="border-b border-neutral-200">
                      <td className="py-1.5 pr-2">{r.omschrijving}</td>
                      <td className="py-1.5 text-right">{formatCurrency(r.bedrag)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="pt-2 font-bold">Totaal incl. btw</td>
                    <td className="pt-2 text-right font-bold">{formatCurrency(totaal)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-3 text-xs text-neutral-500">Dit is een indicatie, geen definitieve offerte.</p>
            </div>
            <p className="text-sm text-muted-foreground">Downloaden en opslaan kan met een gratis account.</p>
            <Link
              href="/registreren"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Maak een gratis account
            </Link>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
