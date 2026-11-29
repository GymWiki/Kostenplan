import Link from "next/link"
import * as React from "react"
import type { VariantProps } from "class-variance-authority"

import { cn } from "@/app/lib/cn"
import { buttonVariants } from "@/app/components/shadcn/button"

// Link in knopvorm (toevoeging voor Kostenplan): dezelfde stijl als shadcn Button, maar als <a> via next/link.
function LinkButton({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) {
  return <Link data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { LinkButton }
