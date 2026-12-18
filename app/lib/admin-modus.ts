import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prismaBasis, prismaHaak } from "@/app/lib/prisma";

// "Open in editor namens klant". De cookie bevat alleen een willekeurig token; wie dat token bij welk bedrijf hoort staat server-side
// (AdminSessie, als hash). Een cookie die iemand zelf maakt of aanpast doet dus niets. De sessie werkt alleen samen met een account met
// de admin-claim (zie requireActiveCompany in dal.ts) en verloopt vanzelf.
export const ADMIN_COOKIE = "kostenplan_admin_sessie";
const GELDIG_UREN = 4;

export type AdminModus = { adminUserId: string; adminEmail: string; companyId: string };

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function maakAdminSessie(admin: { id: string; email: string }, companyId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const verlooptOp = new Date(Date.now() + GELDIG_UREN * 3600_000);
  await prismaBasis.adminSessie.deleteMany({ where: { adminUserId: admin.id } });
  await prismaBasis.adminSessie.create({ data: { tokenHash: hash(token), adminUserId: admin.id, adminEmail: admin.email, companyId, verlooptOp } });
  (await cookies()).set(ADMIN_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: GELDIG_UREN * 3600 });
}

export async function stopAdminSessie(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) await prismaBasis.adminSessie.deleteMany({ where: { tokenHash: hash(token) } });
  jar.delete(ADMIN_COOKIE);
}

// Korte geheugencache: het auditlog vraagt dit bij elke schrijfactie, en dan hoeft dat niet elke keer de database te raken.
const cache = new Map<string, { sessie: AdminModus | null; tot: number }>();

// Alleen lezen via prismaHaak (eigen verbinding): deze functie draait ook binnen schrijfacties van de app.
export async function leesAdminSessie(): Promise<AdminModus | null> {
  let token: string | undefined;
  try {
    token = (await cookies()).get(ADMIN_COOKIE)?.value;
  } catch {
    return null; // buiten een request (scripts, build)
  }
  if (!token) return null;
  const sleutel = hash(token);
  const nu = Date.now();
  const bewaard = cache.get(sleutel);
  if (bewaard && bewaard.tot > nu) return bewaard.sessie;
  const rij = await prismaHaak.adminSessie.findUnique({ where: { tokenHash: sleutel } });
  const sessie = rij && rij.verlooptOp.getTime() > nu ? { adminUserId: rij.adminUserId, adminEmail: rij.adminEmail, companyId: rij.companyId } : null;
  cache.set(sleutel, { sessie, tot: nu + 10_000 });
  if (cache.size > 200) cache.clear();
  return sessie;
}

export async function isAdminModus(): Promise<boolean> {
  return (await leesAdminSessie()) !== null;
}
