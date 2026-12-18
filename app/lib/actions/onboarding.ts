"use server";

import { requireUser, verifySupabaseUser } from "@/app/lib/dal";
import { isAdminClaim } from "@/app/lib/admin-rechten";
import { prisma } from "@/app/lib/prisma";
import { HINT_IDS } from "@/app/lib/onboarding-voortgang";

// Voortgang van de zachte onboarding (rondleiding, checklist, hints), per gebruiker opgeslagen. Elke actie schrijft alleen voor de
// ingelogde gebruiker zelf; een beheerder die meekijkt namens een klant schrijft niets.
export type OnboardingPatch =
  | { soort: "rondleiding"; status: "afgerond" | "overgeslagen" }
  | { soort: "checklist"; gesloten?: boolean; ingeklapt?: boolean }
  | { soort: "uitgeprobeerd" }
  | { soort: "hint"; id: string };

export async function slaOnboardingOp(patch: OnboardingPatch): Promise<void> {
  if (isAdminClaim(await verifySupabaseUser())) return;
  const user = await requireUser();

  const data: { rondleiding?: string; checklistGesloten?: boolean; checklistIngeklapt?: boolean; uitgeprobeerdOp?: Date } = {};
  let hint: string | null = null;
  if (patch.soort === "rondleiding" && (patch.status === "afgerond" || patch.status === "overgeslagen")) data.rondleiding = patch.status;
  else if (patch.soort === "checklist") {
    if (typeof patch.gesloten === "boolean") data.checklistGesloten = patch.gesloten;
    if (typeof patch.ingeklapt === "boolean") data.checklistIngeklapt = patch.ingeklapt;
  } else if (patch.soort === "uitgeprobeerd") data.uitgeprobeerdOp = new Date();
  else if (patch.soort === "hint" && (HINT_IDS as readonly string[]).includes(patch.id)) hint = patch.id;
  else return;

  await prisma.$transaction(async (tx) => {
    // Het eerste moment van uitproberen blijft staan.
    const rij = await tx.onboardingVoortgang.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data.uitgeprobeerdOp ? {} : data });
    if (data.uitgeprobeerdOp) await tx.onboardingVoortgang.updateMany({ where: { userId: user.id, uitgeprobeerdOp: null }, data: { uitgeprobeerdOp: data.uitgeprobeerdOp } });
    if (hint && !rij.gesloten.includes(hint)) await tx.onboardingVoortgang.update({ where: { userId: user.id }, data: { gesloten: { push: hint } } });
  });
}
