import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";
import { prismaBasis } from "@/app/lib/prisma";

// Een expliciete regel in het auditlog voor een actie in het support-dashboard zelf (buiten de admin-modus, dus niet door de
// automatische logging van schrijfacties opgepakt).
export async function logAdminActie(admin: { id: string; email?: string | null }, regel: { companyId?: string | null; model: string; actie: string; recordId?: string | null; oud?: Prisma.InputJsonValue; nieuw?: Prisma.InputJsonValue }) {
  await prismaBasis.adminAuditLog.create({
    data: {
      adminUserId: admin.id,
      adminEmail: admin.email ?? "",
      companyId: regel.companyId ?? null,
      model: regel.model,
      actie: regel.actie,
      recordId: regel.recordId ?? null,
      oud: regel.oud,
      nieuw: regel.nieuw,
    },
  });
}
