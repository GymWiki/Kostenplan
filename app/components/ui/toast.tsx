"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { toast as sonner } from "sonner";
import { Toaster } from "@/app/components/shadcn/sonner";

// Korte, niet-blokkerende meldingen ("Verwijderd", "Rekentool gepubliceerd", "Opslaan mislukt"), gebouwd op shadcn Sonner.
// Veldspecifieke validatiefouten blijven inline; dit is voor gebeurtenissen die niet aan één zichtbaar veld hangen.
// De aanroep (useToast().toast(bericht, soort)) is gelijk gebleven.
type ToastVariant = "success" | "error" | "info";

const ToastContext = createContext<{ toast: (message: string, variant?: ToastVariant) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast() moet binnen een <ToastProvider> gebruikt worden.");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const toast = useCallback((message: string, variant: ToastVariant = "info") => {
    if (variant === "success") sonner.success(message);
    else if (variant === "error") sonner.error(message);
    else sonner(message);
  }, []);
  const waarde = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={waarde}>
      {children}
      <Toaster position="bottom-right" closeButton duration={4000} />
    </ToastContext.Provider>
  );
}
