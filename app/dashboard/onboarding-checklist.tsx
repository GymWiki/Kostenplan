"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Eye, Hammer, Wand2, X } from "lucide-react";
import { cn } from "@/app/lib/cn";
import { Card, CardContent } from "@/app/components/shadcn/card";
import { slaOnboardingOp } from "@/app/lib/actions/onboarding";
import type { OnboardingStap } from "@/app/lib/onboarding";

// Lege staat voor een nieuwe gebruiker: drie gelijkwaardige keuzes, geen verplichte stap.
export function StartKeuzes() {
  const keuzes = [
    { href: "/dashboard/tools?nieuw=1", icoon: Hammer, titel: "Maak zelf je rekentool", tekst: "Kies een sjabloon als voorbeeld en pas het aan.", primair: true },
    { href: "/dashboard/inrichten", icoon: Wand2, titel: "Laat ons het voor je doen", tekst: "Stuur je prijslijst; ons team zet er een rekentool van klaar.", primair: false },
    { href: "/probeer", icoon: Eye, titel: "Bekijk eerst een voorbeeld", tekst: "Probeer een rekentool uit, zonder iets in te vullen.", primair: false },
  ];
  return (
    <section aria-labelledby="start-titel" className="flex flex-col gap-3">
      <div>
        <h2 id="start-titel" className="text-xl font-semibold text-foreground">Welkom bij Kostenplan</h2>
        <p className="mt-1 text-sm text-muted-foreground">Hoe wil je beginnen? Je hoeft nu nog niets in te vullen.</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {keuzes.map((k) => (
          <li key={k.href}>
            <Link
              href={k.href}
              className={cn(
                "flex h-full min-h-11 flex-col gap-2 rounded-xl border p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                k.primair ? "border-primary/40 bg-accent hover:bg-accent/70" : "border-border bg-card hover:bg-secondary"
              )}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><k.icoon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="font-semibold text-foreground">{k.titel}</span>
              <span className="text-sm text-muted-foreground">{k.tekst}</span>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">Beginnen <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Compacte "Aan de slag"-checklist: vinkt vanzelf af, in te klappen en weg te klikken (blijft weg).
export function AanDeSlag({ stappen, ingeklapt: startIngeklapt }: { stappen: OnboardingStap[]; ingeklapt: boolean }) {
  const [ingeklapt, setIngeklapt] = useState(startIngeklapt);
  const [weg, setWeg] = useState(false);
  if (weg) return null;

  const klaar = stappen.filter((s) => s.voltooid).length;
  const alles = klaar === stappen.length;
  const volgende = stappen.find((s) => !s.voltooid);

  return (
    <Card className="border-primary/20">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-foreground">{alles ? "Alles klaar, goed bezig!" : "Aan de slag"}</h2>
            <p className="text-sm text-muted-foreground">{klaar} van {stappen.length} stappen gedaan{volgende && ingeklapt ? ` · volgende: ${volgende.titel.toLowerCase()}` : ""}</p>
          </div>
          <button
            type="button"
            aria-expanded={!ingeklapt}
            aria-label={ingeklapt ? "Checklist uitklappen" : "Checklist inklappen"}
            onClick={() => {
              setIngeklapt(!ingeklapt);
              void slaOnboardingOp({ soort: "checklist", ingeklapt: !ingeklapt });
            }}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-secondary"
          >
            <ChevronDown className={cn("h-5 w-5 transition-transform", !ingeklapt && "rotate-180")} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Checklist verbergen"
            onClick={() => {
              setWeg(true);
              void slaOnboardingOp({ soort: "checklist", gesloten: true });
            }}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-secondary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Voortgang" aria-valuenow={klaar} aria-valuemin={0} aria-valuemax={stappen.length}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((klaar / stappen.length) * 100)}%` }} />
        </div>
        {!ingeklapt && (
          <ul className="flex flex-col gap-1.5">
            {stappen.map((s) => (
              <li key={s.key}>
                <Link
                  href={s.href}
                  className={cn("flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-sm", s.voltooid ? "border-transparent bg-secondary/30" : "border-border bg-card hover:bg-secondary")}
                >
                  <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border", s.voltooid ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                    {s.voltooid && <Check className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block font-semibold", s.voltooid ? "text-muted-foreground line-through" : "text-foreground")}>{s.titel}</span>
                    {!s.voltooid && <span className="block text-muted-foreground">{s.beschrijving}</span>}
                  </span>
                  <span className="sr-only">{s.voltooid ? "Klaar" : "Nog te doen"}</span>
                  {!s.voltooid && <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
