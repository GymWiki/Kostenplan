"use client"

import * as React from "react"
import { Label as LabelPrimitive } from "radix-ui"

import { cn } from "@/app/lib/cn"

// shadcn/ui Label (Radix), met de stijl van het bestaande label.
function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root data-slot="label" className={cn("text-sm font-semibold text-foreground", className)} {...props} />
}

export { Label }
