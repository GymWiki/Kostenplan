"use client";

import { AlertTriangle } from "lucide-react";
import { useOpener } from "@/app/components/ui/use-opener";
import { Button } from "@/app/components/shadcn/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/app/components/shadcn/dialog";

// Gestylede vervanger van window.confirm(), gebouwd op shadcn Dialog. Bedoeld voor de lichte verwijderbevestiging (één rij,
// één materiaal, één notitie); het verwijderen van een heel bedrijf blijft de zwaardere typ-ter-bevestiging-flow.
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  pending = false,
  title,
  description,
  confirmLabel = "Verwijderen",
  cancelLabel = "Annuleren",
  variant = "destructive",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  pending?: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "destructive" | "primary";
}) {
  const opener = useOpener(open);
  return (
    <Dialog open={open} onOpenChange={(aan) => !aan && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-sm"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          opener.current?.focus();
        }}
      >
        <DialogHeader>
          <span
            className={
              variant === "destructive"
                ? "flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                : "flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
            }
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={variant === "primary" ? "default" : variant} disabled={pending} onClick={onConfirm}>
            {pending ? "Bezig…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
