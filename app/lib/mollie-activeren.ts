import type { Payment } from "@mollie/api-client";
import { prisma } from "@/app/lib/prisma";
import { PRIJZEN, MOLLIE_INTERVAL } from "@/app/lib/subscription";
import { parseMollieMetadata } from "@/app/lib/mollie-metadata";

// Wat de webhook nodig heeft van Mollie en van de database; los gezet zodat dit zonder netwerk te testen is.
export type ActiveerAfhankelijkheden = {
  maakAbonnement: (a: {
    customerId: string;
    bedrag: number;
    interval: keyof typeof MOLLIE_INTERVAL;
    plan: "PLUS" | "PRO";
    mandateId: string;
    companyId: string;
    webhookUrl: string;
  }) => Promise<{ id: string; nextPaymentDate?: string | null }>;
  vindBedrijf: (a: { companyId: string | null; legacyUserId: string | null }) => Promise<{ id: string; mollieCustomerId: string | null; mollieSubscriptionId: string | null } | null>;
  slaOp: (companyId: string, data: { plan: "PLUS" | "PRO"; interval: keyof typeof MOLLIE_INTERVAL; subscriptionId: string; periodeEinde: Date | null }) => Promise<void>;
};

export type ActiveerUitslag =
  | { ok: true }
  | { ok: false; reden: "geen-metadata" | "onbekend-bedrijf" | "andere-klant" | "bedrag-klopt-niet" | "al-geactiveerd" };

// Verwerkt een betaalde eerste betaling. Idempotent: een tweede aanroep (Mollie probeert opnieuw, of iemand roept de webhook dubbel aan)
// maakt nooit een tweede abonnement. Controleert dat het bedrag bij het plan hoort en dat de betaling van de klant van dit bedrijf is.
export async function activeerAbonnement(payment: Payment, webhookUrl: string, d: ActiveerAfhankelijkheden): Promise<ActiveerUitslag> {
  const metadata = parseMollieMetadata(payment.metadata);
  if (!metadata || !payment.customerId || !payment.mandateId) return { ok: false, reden: "geen-metadata" };

  const bedrijf = await d.vindBedrijf({ companyId: metadata.companyId, legacyUserId: metadata.legacyUserId });
  if (!bedrijf) return { ok: false, reden: "onbekend-bedrijf" };
  if (!bedrijf.mollieCustomerId || bedrijf.mollieCustomerId !== payment.customerId) return { ok: false, reden: "andere-klant" };

  const { plan, interval } = metadata;
  const bedrag = PRIJZEN[plan][interval];
  if (payment.amount?.currency !== "EUR" || payment.amount.value !== bedrag.toFixed(2)) return { ok: false, reden: "bedrag-klopt-niet" };
  if (bedrijf.mollieSubscriptionId) return { ok: false, reden: "al-geactiveerd" };

  const abonnement = await d.maakAbonnement({ customerId: payment.customerId, bedrag, interval, plan, mandateId: payment.mandateId, companyId: bedrijf.id, webhookUrl });
  await d.slaOp(bedrijf.id, { plan, interval, subscriptionId: abonnement.id, periodeEinde: abonnement.nextPaymentDate ? new Date(abonnement.nextPaymentDate) : null });
  return { ok: true };
}

// Echte koppeling met de database. De advisory-lock zorgt dat twee gelijktijdige webhooks voor hetzelfde bedrijf elkaar niet
// inhalen: de tweede wacht, ziet het abonnement van de eerste en doet niets.
export async function activeerMetSlot(payment: Payment, webhookUrl: string, maakAbonnement: ActiveerAfhankelijkheden["maakAbonnement"]): Promise<ActiveerUitslag> {
  const metadata = parseMollieMetadata(payment.metadata);
  let bedrijfsId: string | null = metadata?.companyId ?? null;
  if (!bedrijfsId && metadata?.legacyUserId) {
    bedrijfsId = (await prisma.company.findUnique({ where: { migratedFromUserId: metadata.legacyUserId }, select: { id: true } }))?.id ?? null;
  }
  if (!bedrijfsId) return { ok: false, reden: metadata ? "onbekend-bedrijf" : "geen-metadata" };
  const id = bedrijfsId;
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"mollie-activeren:" + id}))`;
      return activeerAbonnement(payment, webhookUrl, {
        maakAbonnement,
        vindBedrijf: async () => tx.company.findUnique({ where: { id }, select: { id: true, mollieCustomerId: true, mollieSubscriptionId: true } }),
        slaOp: async (companyId, v) => {
          await tx.company.update({
            where: { id: companyId },
            data: { subscriptionTier: v.plan, subscriptionStatus: "ACTIVE", billingInterval: v.interval, mollieSubscriptionId: v.subscriptionId, huidigePeriodeEind: v.periodeEinde },
          });
        },
      });
    },
    { timeout: 30_000, maxWait: 10_000 }
  );
}
