import { prisma } from "@/app/lib/prisma";

export type Funnel = { account: number; rekentool: number; onderdeel: number; live: number };

// Eenvoudige funnel voor de beheerder: account → eerste rekentool → eerste onderdeel → live. Telt alleen gebruikers die na de zachte
// onboarding zijn gekomen (bestaande gebruikers staan als `bestaand` gemarkeerd). Alles is af te leiden uit bestaande data.
export async function laadFunnel(): Promise<Funnel> {
  const [r] = await prisma.$queryRaw<{ account: bigint; rekentool: bigint; onderdeel: bigint; live: bigint }[]>`
    SELECT
      count(*) AS account,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "CompanyMember" m JOIN "Tool" t ON t."companyId" = m."companyId" WHERE m."userId" = u.id)) AS rekentool,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "CompanyMember" m JOIN "Tool" t ON t."companyId" = m."companyId" JOIN "Product" p ON p."toolId" = t.id WHERE m."userId" = u.id)) AS onderdeel,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "CompanyMember" m JOIN "Company" c ON c.id = m."companyId" WHERE m."userId" = u.id AND c."eersteLiveOp" IS NOT NULL)) AS live
    FROM "User" u LEFT JOIN "OnboardingVoortgang" v ON v."userId" = u.id
    WHERE COALESCE(v."bestaand", false) = false
      AND NOT EXISTS (SELECT 1 FROM "CompanyMember" m JOIN "Company" c ON c.id = m."companyId" WHERE m."userId" = u.id AND c."isTest")`;
  return { account: Number(r.account), rekentool: Number(r.rekentool), onderdeel: Number(r.onderdeel), live: Number(r.live) };
}
