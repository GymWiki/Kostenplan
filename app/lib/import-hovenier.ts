import "server-only";

import { prisma } from "@/app/lib/prisma";
import { hovenierStatus, type HovenierStatus } from "@/app/lib/admin-status";

// Wat de hovenier van zijn aanvraag mag zien: een neutrale status en de datum. Geen interne status, bestand, vragenlijst of
// verwerkingsdetails (die staan alleen in de beheertabellen en komen hier nooit uit).
export type InrichtStatus = { status: HovenierStatus; aangevraagdOp: Date };

export async function laadInrichtStatus(companyId: string): Promise<InrichtStatus | null> {
  const job = await prisma.importJob.findFirst({ where: { companyId }, orderBy: { createdAt: "desc" }, select: { status: true, createdAt: true } });
  return job ? { status: hovenierStatus(job.status), aangevraagdOp: job.createdAt } : null;
}

export async function heeftAanvraagVoorGebruiker(userId: string): Promise<boolean> {
  return (await prisma.importJob.count({ where: { company: { members: { some: { userId } } } } })) > 0;
}

export async function aantalOpenAanvragen(companyId: string): Promise<number> {
  return prisma.importJob.count({ where: { companyId, status: { in: ["ONTVANGEN", "CONCEPT", "IN_REVIEW", "WACHTLIJST"] } } });
}
