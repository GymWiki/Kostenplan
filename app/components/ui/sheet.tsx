"use client";

import { useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/app/components/shadcn/dialog";
import { cn } from "@/app/lib/cn";
import { useOpener } from "@/app/components/ui/use-opener";

// Paneel (modaal venster) met de bestaande Kostenplan-API (open, onClose, title, description), gebouwd op shadcn Dialog.
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const opener = useOpener(open);
  return (
    <Dialog open={open} onOpenChange={(aan) => !aan && onClose()}>
      <DialogContent
        className={cn("max-h-[92dvh] overflow-y-auto", className)}
        onCloseAutoFocus={(e) => {
          // Een bestuurd venster heeft geen trigger: de focus gaat terug naar wat hem opende.
          e.preventDefault();
          opener.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
