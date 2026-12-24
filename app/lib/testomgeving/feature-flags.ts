import "server-only";

import { cache } from "react";
import { prismaBasis } from "@/app/lib/prisma";
import { verifySupabaseUser } from "@/app/lib/dal";
import { isAdminClaim } from "@/app/lib/admin-rechten";
import { leesAdminSessie } from "@/app/lib/admin-modus";
import { flagsVoorContext, type FlagContext } from "./feature-flags-regels";

// Alle vlaggen zoals ze voor de huidige bezoeker gelden. Zonder inlog (publieke pagina's) staat alles uit, behalve wat voor iedereen aan staat.
export const laadFlags = cache(async (): Promise<Record<string, boolean>> => {
  const ctx: FlagContext = { isTest: false, isAdmin: false };
  try {
    const user = await verifySupabaseUser();
    ctx.isAdmin = isAdminClaim(user);
    const sessie = ctx.isAdmin ? await leesAdminSessie() : null;
    if (sessie && sessie.adminUserId === user.id) {
      const bedrijf = await prismaBasis.company.findUnique({ where: { id: sessie.companyId }, select: { isTest: true } });
      ctx.isTest = bedrijf?.isTest ?? false;
    }
  } catch {
    // niet ingelogd
  }
  const flags = await prismaBasis.featureFlag.findMany({ select: { sleutel: true, bereik: true } });
  return flagsVoorContext(flags, ctx);
});

// Server: `if (await isEnabled("sleutel")) …`. Client: zie feature-flags-client.tsx (useIsEnabled).
export async function isEnabled(sleutel: string): Promise<boolean> {
  return (await laadFlags())[sleutel] === true;
}
