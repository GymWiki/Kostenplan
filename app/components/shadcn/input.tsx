import * as React from "react"

import { cn } from "@/app/lib/cn"

// shadcn/ui Input, afgestemd op het bestaande tekstveld (app/components/ui/input.tsx): rand 1,5 px in de aparte
// invoerrandkleur (≥ 3:1), 44 px hoog en 16 px tekst (onder 16 px zoomt iOS Safari in) en dezelfde focusring.
const veldBasis =
  "flex w-full rounded-md border-[1.5px] border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:opacity-60 aria-[invalid=true]:border-destructive"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(veldBasis, "h-11", className)} {...props} />
}

// Decimaal invoerveld voor bedragen en hoeveelheden. Bewust geen type="number": met een Nederlands toetsenbord gaat
// een decimale komma daarin stil verloren (zie de toelichting bij DecimalInput in app/components/ui/input.tsx).
function DecimalInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="text" inputMode="decimal" autoComplete="off" data-slot="input" className={cn(veldBasis, "h-11", className)} {...props} />
}

export { Input, DecimalInput }
