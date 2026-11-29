import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/app/lib/cn"
import { Slot } from "radix-ui"

// shadcn/ui Button, afgestemd op de bestaande Kostenplan-knop (app/components/ui/button.tsx): dezelfde varianten, maten en
// klassen, zodat het uiterlijk 1-op-1 gelijk blijft. Nieuw t.o.v. de oude knop: `asChild` en de data-slot-attributen.
const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
  {
    variants: {
      variant: {
        // "default" is de shadcn-naam; "primary" is de naam die de bestaande aanroepen gebruiken.
        default: "bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm",
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border",
        outline: "border border-border bg-transparent hover:bg-secondary text-foreground",
        ghost: "bg-transparent hover:bg-secondary text-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:opacity-90",
      },
      size: {
        sm: "h-11 px-3 text-sm gap-1.5 md:h-9",
        md: "h-10 px-4 text-sm gap-2",
        default: "h-10 px-4 text-sm gap-2",
        lg: "h-12 px-6 text-base gap-2",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
