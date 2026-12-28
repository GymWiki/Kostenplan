import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { effectiveTier, PLAN_LABELS } from "@/app/lib/subscription";
import { INTERNE_STATUS_LABEL, INTERNE_STATUS_VOLGORDE, isImportStatus } from "@/app/lib/admin-status";
import { Badge } from "@/app/components/shadcn/badge";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/app/components/shadcn/table";
import type { Prisma, SubscriptionTier } from "@/app/generated/prisma/client";

const PER_PAGINA = 50;
const TIERS: SubscriptionTier[] = ["GRATIS", "PLUS", "PRO"];

// Klantenlijst: alle hoveniers (bedrijven) met zoeken en filteren op abonnement, rekentools en onboardingstatus.
export default async function AdminKlanten({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const een = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const q = een("q");
  const tier = TIERS.find((t) => t === een("abonnement"));
  const status = isImportStatus(een("status")) ? (een("status") as (typeof INTERNE_STATUS_VOLGORDE)[number]) : een("status") === "geen" ? "geen" : null;
  const tools = een("tools"); // "met" | "zonder"
  const toonTest = een("test") === "1";
  const pagina = Math.max(1, Number.parseInt(een("pagina"), 10) || 1);

  const where: Prisma.CompanyWhereInput = { AND: [] };
  const and = where.AND as Prisma.CompanyWhereInput[];
  if (q) {
    and.push({
      OR: [
        { naam: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { kvkNummer: { contains: q, mode: "insensitive" } },
        { creator: { email: { contains: q, mode: "insensitive" } } },
        { members: { some: { user: { email: { contains: q, mode: "insensitive" } } } } },
      ],
    });
  }
  // Het geldende abonnement: de handmatige override wint van het betaalde abonnement.
  // Testaccounts (Testomgeving) staan standaard niet in de klantenlijst en tellen niet mee in de aantallen.
  if (!toonTest) and.push({ isTest: false });
  if (tier) and.push({ OR: [{ overrideTier: tier }, { overrideTier: null, subscriptionTier: tier }] });
  if (tools === "met") and.push({ tools: { some: { deletedAt: null } } });
  if (tools === "zonder") and.push({ tools: { none: { deletedAt: null } } });
  if (status === "geen") and.push({ importJobs: { none: {} } });
  else if (status) and.push({ importJobs: { some: { status } } });

  const [totaal, bedrijven] = await Promise.all([
    prisma.company.count({ where }),
    prisma.company.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (pagina - 1) * PER_PAGINA,
      take: PER_PAGINA,
      select: {
        id: true,
        naam: true,
        slug: true,
        subscriptionTier: true,
        overrideTier: true,
        createdAt: true,
        creator: { select: { email: true } },
        tools: { where: { deletedAt: null }, select: { status: true } },
        importJobs: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
      },
    }),
  ]);
  const paginas = Math.max(1, Math.ceil(totaal / PER_PAGINA));
  const link = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, abonnement: tier ?? "", status: status ?? "", tools, test: toonTest ? "1" : "", pagina: String(p) })) if (v) u.set(k, v);
    return `/admin?${u.toString()}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Klanten</h1>
        <p className="text-sm text-muted-foreground">{totaal} {totaal === 1 ? "bedrijf" : "bedrijven"}</p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3" role="search" aria-label="Klanten zoeken en filteren">
        <label className="flex min-w-[16rem] flex-1 flex-col gap-1 text-sm font-medium text-foreground">
          Zoeken
          <Input name="q" defaultValue={q} placeholder="Bedrijf, e-mail, slug of KvK-nummer" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          Abonnement
          <NativeSelect name="abonnement" defaultValue={tier ?? ""}>
            <option value="">Alle</option>
            {TIERS.map((t) => <option key={t} value={t}>{PLAN_LABELS[t]}</option>)}
          </NativeSelect>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          Rekentools
          <NativeSelect name="tools" defaultValue={tools}>
            <option value="">Alle</option>
            <option value="met">Met rekentool</option>
            <option value="zonder">Zonder rekentool</option>
          </NativeSelect>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
          Onboarding
          <NativeSelect name="status" defaultValue={status ?? ""}>
            <option value="">Alle</option>
            <option value="geen">Geen aanvraag</option>
            {INTERNE_STATUS_VOLGORDE.map((s) => <option key={s} value={s}>{INTERNE_STATUS_LABEL[s]}</option>)}
          </NativeSelect>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-foreground">
          <input type="checkbox" name="test" value="1" defaultChecked={toonTest} className="h-5 w-5" /> Toon testaccounts
        </label>
        <Button type="submit" className="h-11">Filter</Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bedrijf</TableHead>
              <TableHead>Hovenier</TableHead>
              <TableHead>Abonnement</TableHead>
              <TableHead>Rekentools</TableHead>
              <TableHead>Onboarding</TableHead>
              <TableHead>Sinds</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bedrijven.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Geen klanten gevonden.</TableCell></TableRow>
            )}
            {bedrijven.map((b) => {
              const geldig = effectiveTier(b);
              const live = b.tools.filter((t) => t.status === "GEPUBLICEERD").length;
              return (
                <TableRow key={b.id}>
                  <TableCell>
                    <Link href={`/admin/klanten/${b.id}`} className="font-semibold text-foreground underline-offset-2 hover:underline">{b.naam}</Link>
                    <div className="text-xs text-muted-foreground">{b.slug}</div>
                  </TableCell>
                  <TableCell className="text-sm">{b.creator.email}</TableCell>
                  <TableCell>
                    <Badge variant={geldig === "PRO" ? "success" : "secondary"}>{PLAN_LABELS[geldig]}</Badge>
                    {b.overrideTier && <span className="ml-1 text-xs text-muted-foreground">(handmatig)</span>}
                  </TableCell>
                  <TableCell className="text-sm">{b.tools.length}{b.tools.length > 0 ? ` (${live} live)` : ""}</TableCell>
                  <TableCell>{b.importJobs[0] ? <Badge variant="outline">{INTERNE_STATUS_LABEL[b.importJobs[0].status]}</Badge> : <span className="text-muted-foreground">–</span>}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{b.createdAt.toLocaleDateString("nl-NL")}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {paginas > 1 && (
        <nav aria-label="Pagina's" className="flex items-center justify-between text-sm">
          {pagina > 1 ? <Link href={link(pagina - 1)} className="font-medium underline">Vorige</Link> : <span />}
          <span className="text-muted-foreground">Pagina {pagina} van {paginas}</span>
          {pagina < paginas ? <Link href={link(pagina + 1)} className="font-medium underline">Volgende</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
