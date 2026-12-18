import { prisma } from "@/app/lib/prisma";

export type Voortgang = {
  bestaand: boolean;
  rondleiding: string | null;
  checklistGesloten: boolean;
  checklistIngeklapt: boolean;
  uitgeprobeerd: boolean;
  gesloten: string[];
};

// Hints die een gebruiker weg kan klikken (de server accepteert alleen deze ids).
export const HINT_IDS = ["eerste-onderdeel"] as const;

// Alleen lezen: een paginaweergave schrijft niets (ook niet in beheerdersmodus). Geen rij = nieuwe gebruiker, nog niets gezien.
export async function leesVoortgang(userId: string): Promise<Voortgang> {
  const rij = await prisma.onboardingVoortgang.findUnique({ where: { userId } });
  return {
    bestaand: rij?.bestaand ?? false,
    rondleiding: rij?.rondleiding ?? null,
    checklistGesloten: rij?.checklistGesloten ?? false,
    checklistIngeklapt: rij?.checklistIngeklapt ?? false,
    uitgeprobeerd: Boolean(rij?.uitgeprobeerdOp),
    gesloten: rij?.gesloten ?? [],
  };
}

// De rondleiding start vanzelf alleen voor een nieuwe gebruiker die hem nog niet gezien heeft.
export const toonRondleiding = (v: Voortgang) => !v.bestaand && v.rondleiding === null;
