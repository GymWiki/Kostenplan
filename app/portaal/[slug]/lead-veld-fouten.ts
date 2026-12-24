import { useState } from "react";
import { isGeldigTelefoon, TELEFOON_FOUT } from "@/app/lib/lead-validatie";

const EMAIL_PATROON = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LeadVeld = "naam" | "email" | "telefoon";

// Dezelfde regels als de server (lead-versturen.tsx), zodat de klant direct na het verlaten van een veld ziet wat er niet klopt.
export function leadVeldFout(veld: LeadVeld, waarde: string): string | undefined {
  const w = waarde.trim();
  if (veld === "naam") return w ? undefined : "Vul je naam in";
  if (veld === "email") return EMAIL_PATROON.test(w) ? undefined : "Vul een geldig e-mailadres in";
  return isGeldigTelefoon(w) ? undefined : TELEFOON_FOUT;
}

// Fout verschijnt na het verlaten van het veld en verdwijnt zodra de invoer klopt.
export function useLeadVeldFouten() {
  const [fouten, setFouten] = useState<Partial<Record<LeadVeld, string>>>({});
  const [aangeraakt, setAangeraakt] = useState<Partial<Record<LeadVeld, boolean>>>({});
  return {
    fouten,
    bijVerlaten(veld: LeadVeld, waarde: string) {
      setAangeraakt((a) => ({ ...a, [veld]: true }));
      setFouten((f) => ({ ...f, [veld]: leadVeldFout(veld, waarde) }));
    },
    bijWijzigen(veld: LeadVeld, waarde: string) {
      if (!aangeraakt[veld]) return;
      setFouten((f) => ({ ...f, [veld]: leadVeldFout(veld, waarde) }));
    },
  };
}
