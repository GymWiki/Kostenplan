"use client";

import { MoreHorizontal } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { DropdownMenu as Menu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/shadcn/dropdown-menu";

// "•••"-menu voor secundaire rij-acties, met de bestaande Kostenplan-API (items, ariaLabel, align, trigger), gebouwd op shadcn
// DropdownMenu.
export type DropdownMenuItem = {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
};

export function DropdownMenu({
  items,
  ariaLabel = "Meer acties",
  align = "end",
  trigger,
  className,
}: {
  items: DropdownMenuItem[];
  ariaLabel?: string;
  align?: "start" | "end";
  trigger?: React.ReactNode;
  className?: string;
}) {
  return (
    <Menu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={ariaLabel} className={className}>
          {trigger ?? <MoreHorizontal />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-52">
        {items.map((item) => (
          <DropdownMenuItem key={item.label} disabled={item.disabled} variant={item.destructive ? "destructive" : "default"} onSelect={() => item.onSelect()}>
            {item.icon && <item.icon className="h-4 w-4 shrink-0" />}
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </Menu>
  );
}
