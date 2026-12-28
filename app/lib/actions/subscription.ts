"use server";

import { redirect } from "next/navigation";
import { SequenceType } from "@mollie/api-client";
import { requireActiveCompany } from "@/app/lib/dal";
import { prisma } from "@/app/lib/prisma";
import { getMollieClient, getMollieWebhookUrl } from "@/app/lib/mollie";
import { getBaseUrl } from "@/app/lib/url";
import { checkoutSchema } from "@/app/lib/validation";
import { MOLLIE_INTERVAL, PRIJZEN } from "@/app/lib/subscription";

export type CheckoutFormState = { error?: string } | null;

// Een storing bij de betaalprovider (of geen verbinding) geeft een Nederlandse melding bij de knop, geen kale foutpagina.
// Een redirect van Next.js is geen fout en moet doorgaan.
export async function startCheckoutAction(
  vorige: CheckoutFormState,
  formData: FormData
): Promise<CheckoutFormState> {
  try {
    return await startCheckout(vorige, formData);
  } catch (e) {
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_")) throw e;
    console.error("[abonnement] checkout mislukt", e);
    return { error: "We kunnen nu geen verbinding maken met de betaalpagina. Er is niets afgeschreven. Probeer het over een paar minuten opnieuw." };
  }
}

async function startCheckout(
  _prevState: CheckoutFormState,
  formData: FormData
): Promise<CheckoutFormState> {
  const { user, company, adminModus } = await requireActiveCompany();
  // Een beheerder die namens een klant meekijkt, start nooit een betaling.
  if (adminModus) return { error: "Betalen kan niet in de beheerdersmodus." };

  const parsed = checkoutSchema.safeParse({
    plan: formData.get("plan"),
    interval: formData.get("interval"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Ongeldige invoer" };
  }
  const { plan, interval } = parsed.data;

  // Downgraden naar Gratis: het lopende Mollie-abonnement opzeggen (indien
  // aanwezig) in plaats van een betaling te starten.
  if (plan === "GRATIS") {
    if (company.mollieSubscriptionId && company.mollieCustomerId) {
      const mollie = getMollieClient();
      await mollie.customerSubscriptions.cancel(company.mollieSubscriptionId, {
        customerId: company.mollieCustomerId,
      });
    }
    await prisma.company.update({
      where: { id: company.id },
      data: {
        subscriptionTier: "GRATIS",
        subscriptionStatus: company.mollieSubscriptionId ? "CANCELED" : "GEEN",
      },
    });
    redirect("/dashboard/profiel/abonnement?gewijzigd=1");
  }

  const mollie = getMollieClient();
  const bedrag = PRIJZEN[plan][interval];
  const baseUrl = await getBaseUrl();

  // Al een actief Mollie-abonnement: pas het bestaande abonnement aan
  // (ander bedrag/interval) in plaats van een nieuwe eerste-betaling/mandaat
  // te starten — dat zou een tweede, dubbel-lopend abonnement opleveren.
  if (company.mollieSubscriptionId && company.mollieCustomerId && company.subscriptionStatus === "ACTIVE") {
    await mollie.customerSubscriptions.update(company.mollieSubscriptionId, {
      customerId: company.mollieCustomerId,
      amount: { currency: "EUR", value: bedrag.toFixed(2) },
      interval: MOLLIE_INTERVAL[interval],
      metadata: { companyId: company.id, plan, interval },
    });
    await prisma.company.update({
      where: { id: company.id },
      data: { subscriptionTier: plan, billingInterval: interval },
    });
    redirect("/dashboard/profiel/abonnement?gewijzigd=1");
  }

  // Nieuwe (of nog niet eerder betalende) klant: eerst een Mollie-customer
  // aanmaken als die er nog niet is.
  let customerId = company.mollieCustomerId;
  if (!customerId) {
    const customer = await mollie.customers.create({
      name: company.naam,
      email: user.email,
      metadata: { companyId: company.id },
    });
    customerId = customer.id;
    await prisma.company.update({ where: { id: company.id }, data: { mollieCustomerId: customerId } });
  }

  const intervalLabel = interval === "JAARLIJKS" ? "jaarlijks" : "maandelijks";
  const payment = await mollie.payments.create({
    amount: { currency: "EUR", value: bedrag.toFixed(2) },
    description: `Kostenplan ${plan} (${intervalLabel})`,
    redirectUrl: `${baseUrl}/dashboard/profiel/abonnement?checkout=afgerond`,
    webhookUrl: getMollieWebhookUrl(baseUrl),
    customerId,
    sequenceType: SequenceType.first,
    metadata: { companyId: company.id, plan, interval },
  });

  const checkoutUrl = payment.getCheckoutUrl();
  if (!checkoutUrl) {
    return { error: "Kon geen betaallink aanmaken. Probeer het opnieuw." };
  }

  redirect(checkoutUrl);
}
