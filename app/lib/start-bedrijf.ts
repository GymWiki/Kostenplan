import { prisma } from "@/app/lib/prisma";
import { generateUniqueSlug } from "@/app/lib/slug";

// Geen aparte "maak je bedrijf aan"-stap meer: wie nog geen bedrijf heeft, krijgt er bij het eerste dashboardbezoek één met een
// neutrale naam. De hovenier past die later aan in Profiel, op het moment dat het nodig is.
// Bewust GEEN "use server": dit mag niet van buiten aanroepbaar zijn.
export const STANDAARD_BEDRIJFSNAAM = "Mijn bedrijf";

export async function maakStartBedrijf(userId: string) {
  return prisma.$transaction(async (tx) => {
    // Twee tabbladen tegelijk mogen niet twee bedrijven opleveren.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const bestaand = await tx.companyMember.findFirst({ where: { userId }, include: { company: true }, orderBy: { createdAt: "asc" } });
    if (bestaand) return bestaand;
    const company = await tx.company.create({
      data: {
        naam: STANDAARD_BEDRIJFSNAAM,
        slug: await generateUniqueSlug(STANDAARD_BEDRIJFSNAAM, tx),
        createdBy: userId,
        members: { create: { userId, rol: "owner" } },
      },
    });
    return tx.companyMember.findFirstOrThrow({ where: { userId, companyId: company.id }, include: { company: true } });
  });
}
