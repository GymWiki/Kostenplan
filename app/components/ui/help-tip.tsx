"use client";

import { HelpCircle } from "lucide-react";
import { cn } from "@/app/lib/cn";
import { getHelpContent, type HelpContentKey } from "@/app/lib/helpContent";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/shadcn/popover";

type HelpTipProps = {
  contentKey?: HelpContentKey;
  title?: string;
  description?: string;
  className?: string;
};

// Klik-om-te-openen uitlegicoontje (geen hover, want de app draait ook op mobiel), gebouwd op shadcn Popover. Positie, sluiten met
// Escape of buiten klikken en de focus regelt Radix.
export function HelpTip({ contentKey, title, description, className }: HelpTipProps) {
  const base = contentKey ? getHelpContent(contentKey) : null;
  const resolvedTitle = title ?? base?.title ?? "";
  const resolvedDescription = description ?? base?.description ?? "";

  return (
    <span className={cn("relative inline-flex", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={resolvedTitle ? `Uitleg: ${resolvedTitle}` : "Meer uitleg"}
            className="relative after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-11 after:min-w-11 after:-translate-x-1/2 after:-translate-y-1/2 inline-flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto max-w-[min(280px,calc(100vw-2rem))] p-3 text-left" collisionPadding={16}>
          {resolvedTitle && <p className="text-sm font-medium text-foreground">{resolvedTitle}</p>}
          {resolvedDescription && <p className="mt-1 text-xs text-muted-foreground">{resolvedDescription}</p>}
        </PopoverContent>
      </Popover>
    </span>
  );
}
