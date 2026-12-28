import { describe, expect, it, vi, beforeEach } from "vitest";

const get = vi.fn();
const update = vi.fn();
vi.mock("@/app/lib/mollie", () => ({ getMollieClient: () => ({ payments: { get }, customerSubscriptions: { get: vi.fn(), create: vi.fn() } }), getMollieWebhookUrl: () => "https://x/webhook" }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: { company: { updateMany: update, update, findUnique: vi.fn() }, $transaction: vi.fn(), $executeRaw: vi.fn() },
}));

const { POST } = await import("./route");
const verzoek = (body: string, type = "application/x-www-form-urlencoded") =>
  new Request("https://kostenplan.nl/api/mollie/webhook", { method: "POST", headers: { "content-type": type }, body }) as unknown as import("next/server").NextRequest;

describe("Mollie-webhook", () => {
  beforeEach(() => {
    get.mockReset();
    update.mockReset();
  });
  it("weigert een verzoek zonder betaal-id", async () => {
    const r = await POST(verzoek("niets=1"));
    expect(r.status).toBe(400);
    expect(get).not.toHaveBeenCalled();
  });
  it("een nep-webhook met een verzonnen id activeert niets: de status wordt bij Mollie opgehaald en Mollie kent het id niet", async () => {
    get.mockRejectedValue(new Error("Not found"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await POST(verzoek("id=tr_verzonnen"));
    expect(get).toHaveBeenCalledWith("tr_verzonnen");
    expect(r.status).toBe(200);
    expect(update).not.toHaveBeenCalled();
  });
  it("vertrouwt de inhoud van het verzoek niet: een niet-betaalde betaling activeert niets, hoe de body ook luidt", async () => {
    get.mockResolvedValue({ id: "tr_1", status: "open", sequenceType: "first", metadata: { companyId: "c1", plan: "PRO", interval: "MAANDELIJKS" } });
    const r = await POST(verzoek("id=tr_1&status=paid&plan=PRO"));
    expect(r.status).toBe(200);
    expect(update).not.toHaveBeenCalled();
  });
});
