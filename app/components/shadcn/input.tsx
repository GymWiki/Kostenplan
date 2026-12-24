"use client"

import * as React from "react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/app/lib/cn"

// Standaard shadcn/ui Input.
const inputKlassen = [
  "h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
  "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
]

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(inputKlassen, className)} {...props} />
}

// Toevoeging voor Kostenplan (geen onderdeel van shadcn): decimaal invoerveld voor bedragen en hoeveelheden, met dezelfde
// stijl. Bewust geen type="number": met een Nederlands toetsenbord gaat een decimale komma daarin stil verloren.
function DecimalInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="text" inputMode="decimal" autoComplete="off" data-slot="input" className={cn(inputKlassen, className)} {...props} />
}

// Wachtwoordveld met knop om het te tonen of te verbergen (toevoeging voor Kostenplan).
function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [zichtbaar, setZichtbaar] = React.useState(false)
  return (
    <div className="relative">
      <input type={zichtbaar ? "text" : "password"} data-slot="input" className={cn(inputKlassen, "pr-10", className)} {...props} />
      <button
        type="button"
        onClick={() => setZichtbaar((v) => !v)}
        aria-label={zichtbaar ? "Verberg wachtwoord" : "Toon wachtwoord"}
        className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
      >
        {zichtbaar ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

export { Input, DecimalInput, PasswordInput }
