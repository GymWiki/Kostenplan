import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/app/lib/prisma";

// Snelheidslimiet in de database: werkt over alle serverinstanties heen (de in-memory variant in rate-limit.ts
// geldt maar per instantie). Slaat alleen een hash op, nooit het IP-adres of e-mailadres zelf.
// Bij een databasefout laten we het verzoek door (fail-open): een storing mag inloggen of een aanvraag niet blokkeren.
export function limietSleutel(soort: string, waarde: string): string {
  return `${soort}:${createHash("sha256").update(waarde.trim().toLowerCase()).digest("hex").slice(0, 32)}`;
}

export async function teVeelVerzoekenDb(soort: string, waarde: string, max: number, vensterMs: number): Promise<boolean> {
  if (process.env.TEST_PAGES === "1" && process.env.RATE_LIMIT_IN_TEST !== "1") return false;
  const sleutel = limietSleutel(soort, waarde);
  try {
    const vanaf = new Date(Date.now() - vensterMs);
    const aantal = await prisma.snelheidsLimiet.count({ where: { sleutel, createdAt: { gte: vanaf } } });
    if (aantal >= max) return true;
    await prisma.snelheidsLimiet.create({ data: { sleutel } });
    if (Math.random() < 0.02) await prisma.snelheidsLimiet.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600_000) } } });
    return false;
  } catch (e) {
    console.warn("[limiet] database niet bereikbaar, verzoek toegelaten", e instanceof Error ? e.name : "fout");
    return false;
  }
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "onbekend").trim().slice(0, 64);
}
