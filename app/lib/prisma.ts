import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prismaBasis: PrismaClient | undefined;
};

// max: 1 — DATABASE_URL wijst naar Supabase's transaction pooler (poort
// 6543), die zelf al veel clients multiplext over een klein aantal echte
// Postgres-verbindingen. Elke serverless function-instantie hoeft daar maar
// één sessie tegelijk mee te onderhouden; met de pg-default (10) opende elke
// instantie tot 10 verbindingen bij de pooler tegelijk, wat bij meerdere
// gelijktijdige Vercel-invocaties al snel de pool_size-limiet van de pooler
// zelf raakte ("EMAXCONNSESSION max clients reached in session mode").
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: 1,
});

// Altijd hergebruiken via een globalThis-singleton, ook in productie — niet
// (zoals voorheen) alleen in dev. Zonder dit maakt elke koude/warme
// serverless-invocatie waarin deze module opnieuw wordt geëvalueerd in
// principe een nieuwe PrismaClient (en dus een nieuwe pg Pool) aan, wat het
// verbindingsprobleem hierboven alleen maar erger maakt.
//
// `prismaBasis` is de kale client; hou die voor schrijfacties van het
// publicatiesysteem zelf. `prisma` (overal elders) is dezelfde client met één
// extra haak: een schrijfactie op iets wat in de rekentool-embed terechtkomt
// plant na afloop een nieuwe snapshot (zie app/lib/snapshot/plan.ts). De haak
// faalt nooit en vertraagt het opslaan niet.
export const prismaBasis = globalForPrisma.prismaBasis ?? new PrismaClient({ adapter });
globalForPrisma.prismaBasis = prismaBasis;

// Eigen, aparte verbinding voor de haak hieronder. Met `max: 1` houdt een
// lopende interactieve transactie de enige verbinding van `prismaBasis` vast;
// de haak mag daar nooit op wachten (dan blijft de transactie hangen tot zijn
// time-out). Deze client doet alleen korte leesacties.
const globalVoorHaak = globalThis as unknown as { prismaHaak: PrismaClient | undefined };
export const prismaHaak =
  globalVoorHaak.prismaHaak ?? new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });
globalVoorHaak.prismaHaak = prismaHaak;

const metSnapshotHaak = prismaBasis.$extends({
  name: "snapshot-publicatie",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const plan = await import("@/app/lib/snapshot/plan");
        if (!process.env.BLOB_READ_WRITE_TOKEN || !plan.raaktSnapshot(model, operation, args)) return query(args);

        // Bewerken/verwijderen: de tool-id's nú opzoeken (verwijderde rijen
        // zijn straks weg). Nieuwe rijen worden pas na afloop opgelost.
        const where = (args as { where?: Record<string, unknown> }).where;
        const voorIds = where ? await plan.toolIdsVoor({ model, where }) : [];
        const resultaat = await query(args);
        try {
          const id = (resultaat as { id?: unknown } | null)?.id;
          const na = typeof id === "string" && (operation === "create" || operation === "upsert")
            ? { model, where: { id } }
            : null;
          // Bewust niet afwachten: alles wat de haak verder doet gebeurt los van
          // deze (eventueel nog lopende) transactie.
          plan.verwerkSchrijfactie(voorIds, na);
        } catch {
          // publiceren mag opslaan nooit laten mislukken
        }
        return resultaat;
      },
    },
  },
});

// Auditlog voor de admin-modus ("Open in editor namens klant"): elke schrijfactie die een beheerder namens een klant doet, komt met
// wie/wat/wanneer en de oude en nieuwe waarde in AdminAuditLog. Zonder admin-sessie (de gewone situatie) kost dit niets: één cookie-check.
// Het log gebruikt de eigen verbinding van prismaHaak en mislukt nooit de schrijfactie zelf.
export const prisma = metSnapshotHaak.$extends({
  name: "admin-audit",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const audit = await import("@/app/lib/admin-audit");
        const { bulkAudit } = await import("@/app/lib/bulk-audit");
        if (bulkAudit.getStore()) return query(args);
        if (!audit.SCHRIJF_ACTIES.has(operation) || audit.NIET_AUDITEN.has(model)) return query(args);
        const { leesAdminSessie } = await import("@/app/lib/admin-modus");
        const sessie = await leesAdminSessie().catch(() => null);
        if (!sessie) return query(args);

        type Rij = Record<string, unknown>;
        const delegate = (prismaHaak as unknown as Record<string, { findMany: (a: unknown) => Promise<Rij[]> }>)[model.charAt(0).toLowerCase() + model.slice(1)];
        const where = (args as { where?: unknown }).where;
        const leestOud = operation === "update" || operation === "updateMany" || operation === "upsert" || operation === "delete" || operation === "deleteMany";
        let oud: Rij[] = [];
        if (leestOud && delegate) oud = await delegate.findMany({ where, take: 20 }).catch(() => []);

        const resultaat = await query(args);
        try {
          const enkel = resultaat && typeof resultaat === "object" && !Array.isArray(resultaat) && !("count" in (resultaat as object)) ? (resultaat as Rij) : null;
          let verschil: { oud: Rij | null; nieuw: Rij | null };
          if (operation === "create") verschil = audit.verschil(null, enkel);
          else if (operation === "update" || operation === "upsert") verschil = audit.verschil(oud[0] ?? null, enkel);
          else if (operation === "delete") verschil = audit.verschil(oud[0] ?? null, null);
          else if (operation === "updateMany") verschil = { oud: { ids: oud.map((r) => r.id) }, nieuw: (args as { data?: Rij }).data ?? null };
          else if (operation === "deleteMany") verschil = { oud: { ids: oud.map((r) => r.id) }, nieuw: null };
          else verschil = { oud: null, nieuw: { aantal: Array.isArray(resultaat) ? resultaat.length : (resultaat as { count?: number })?.count ?? null } };
          const json = (v: Rij | null) => (v === null ? undefined : (JSON.parse(JSON.stringify(v)) as import("@/app/generated/prisma/client").Prisma.InputJsonValue));
          await prismaHaak.adminAuditLog.create({
            data: {
              adminUserId: sessie.adminUserId,
              adminEmail: sessie.adminEmail,
              companyId: sessie.companyId,
              model,
              actie: operation,
              recordId: typeof enkel?.id === "string" ? enkel.id : typeof oud[0]?.id === "string" ? (oud[0].id as string) : null,
              oud: json(verschil.oud),
              nieuw: json(verschil.nieuw),
            },
          });
        } catch (e) {
          console.error("[admin-audit] loggen mislukt", e);
        }
        return resultaat;
      },
    },
  },
});
