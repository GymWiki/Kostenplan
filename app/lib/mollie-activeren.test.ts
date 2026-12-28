import { describe, expect, it, vi } from "vitest";
import type { Payment } from "@mollie/api-client";

vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));
const { activeerAbonnement } = await import("./mollie-activeren");

const betaling = (o: Record<string, unknown> = {}) =>
  ({
    id: "tr_1",
    customerId: "cst_1",
    mandateId: "mdt_1",
    amount: { currency: "EUR", value: "29.00" },
    metadata: { companyId: "c1", plan: "PLUS", interval: "MAANDELIJKS" },
    ...o,
  }) as unknown as Payment;

function deps(bedrijf: { mollieCustomerId: string | null; mollieSubscriptionId: string | null } | null) {
  return {
    maakAbonnement: vi.fn(async () => ({ id: "sub_1", nextPaymentDate: "2027-01-28" })),
    vindBedrijf: vi.fn(async () => (bedrijf ? { id: "c1", ...bedrijf } : null)),
    slaOp: vi.fn(async () => {}),
  };
}

describe("activeerAbonnement", () => {
  it("activeert een geldige eerste betaling precies één keer", async () => {
    const d = deps({ mollieCustomerId: "cst_1", mollieSubscriptionId: null });
    expect(await activeerAbonnement(betaling(), "https://x/webhook", d)).toEqual({ ok: true });
    expect(d.maakAbonnement).toHaveBeenCalledTimes(1);
    expect(d.slaOp).toHaveBeenCalledWith("c1", expect.objectContaining({ plan: "PLUS", subscriptionId: "sub_1" }));
  });
  it("maakt geen tweede abonnement bij een herhaalde webhook", async () => {
    const d = deps({ mollieCustomerId: "cst_1", mollieSubscriptionId: "sub_1" });
    expect(await activeerAbonnement(betaling(), "https://x/webhook", d)).toEqual({ ok: false, reden: "al-geactiveerd" });
    expect(d.maakAbonnement).not.toHaveBeenCalled();
    expect(d.slaOp).not.toHaveBeenCalled();
  });
  it("weigert een bedrag dat niet bij het plan hoort", async () => {
    const d = deps({ mollieCustomerId: "cst_1", mollieSubscriptionId: null });
    const r = await activeerAbonnement(betaling({ amount: { currency: "EUR", value: "1.00" } }), "https://x", d);
    expect(r).toEqual({ ok: false, reden: "bedrag-klopt-niet" });
    expect(d.maakAbonnement).not.toHaveBeenCalled();
  });
  it("weigert een betaling van een andere Mollie-klant", async () => {
    const d = deps({ mollieCustomerId: "cst_ANDERS", mollieSubscriptionId: null });
    expect(await activeerAbonnement(betaling(), "https://x", d)).toEqual({ ok: false, reden: "andere-klant" });
    expect(d.slaOp).not.toHaveBeenCalled();
  });
  it("weigert metadata zonder bekend bedrijf of met een onbekend plan", async () => {
    expect(await activeerAbonnement(betaling(), "https://x", deps(null))).toEqual({ ok: false, reden: "onbekend-bedrijf" });
    const d = deps({ mollieCustomerId: "cst_1", mollieSubscriptionId: null });
    expect(await activeerAbonnement(betaling({ metadata: { companyId: "c1", plan: "ENTERPRISE", interval: "MAANDELIJKS" } }), "https://x", d)).toEqual({ ok: false, reden: "geen-metadata" });
  });
});
