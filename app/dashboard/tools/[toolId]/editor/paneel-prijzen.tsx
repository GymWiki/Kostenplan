"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";
import { TarievenKnop } from "../tarieven-context";
import { WeergaveBlok } from "./paneel-weergave";
import type { WeergaveConfig } from "@/app/lib/weergave/config";

// Sectie "Prijzen": tarieven (arbeid, voorrijkosten, transport), de vanaf-prijs, prijs tonen na de contactgegevens en btw.
export function PaneelPrijzen({ toolId, waarde, onChange, gast }: { toolId: string; waarde: WeergaveConfig; onChange: (patch: Partial<WeergaveConfig>) => void; gast: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-bold text-foreground">Prijzen</h2>
        <p className="text-sm text-muted-foreground">Wat je klant rekent en hoe hij de prijs te zien krijgt.</p>
      </div>
      <section aria-labelledby="prijzen-tarieven" className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
        <h3 id="prijzen-tarieven" className="font-bold text-foreground">
          Tarieven
        </h3>
        <p className="text-sm text-muted-foreground">Je tarief per dagdeel, voorrijkosten en transport gelden voor al je onderdelen.</p>
        <span data-edit-field="tarieven" className="w-fit">
          <TarievenKnop />
        </span>
      </section>
      <div data-edit-field="prijsweergave">
        <WeergaveBlok waarde={waarde} onChange={onChange} metPlaatsing={!gast} deel="prijzen" />
      </div>
      {!gast && (
        <section aria-labelledby="prijzen-btw" className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
          <h3 id="prijzen-btw" className="font-bold text-foreground">
            Btw en andere prijsinstellingen
          </h3>
          <p className="text-sm text-muted-foreground">Het btw-percentage en welke kostenregels je klant ziet in zijn overzicht.</p>
          <Link href={`/dashboard/tools/${toolId}/prijzen`} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md border-[1.5px] border-input px-4 text-sm font-semibold text-foreground hover:bg-secondary">
            <Settings2 className="h-4 w-4" aria-hidden="true" /> Btw en prijsinstellingen openen
          </Link>
        </section>
      )}
    </div>
  );
}
