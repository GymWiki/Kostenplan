import { prisma } from "@/app/lib/prisma";
import { laadFunnel } from "@/app/lib/onboarding-funnel";
import { conversie, formatDuur, gemiddeldeReviewSeconden, weekStart } from "@/app/lib/admin-stats";
import { effectiveTier } from "@/app/lib/subscription";
import { slaAdminInstellingAction } from "@/app/lib/actions/admin";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";

export const metadata = { title: "Instellingen en cijfers" };

export default async function AdminInstellingen({ searchParams }: { searchParams: Promise<{ opgeslagen?: string; fout?: string }> }) {
  const sp = await searchParams;
  const [instelling, concepten, sessies, opgeleverd, dezeWeek, funnel] = await Promise.all([
    prisma.adminInstelling.findUnique({ where: { id: "global" } }),
    prisma.importJob.count({ where: { status: { in: ["CONCEPT", "IN_REVIEW", "KLAAR", "LIVE"] }, company: { isTest: false } } }),
    prisma.reviewSessie.findMany({ where: { importJob: { company: { isTest: false } } }, select: { importJobId: true, startOp: true, eindOp: true }, take: 5000 }),
    prisma.importJob.findMany({ where: { status: { in: ["KLAAR", "LIVE"] }, company: { isTest: false } }, select: { company: { select: { subscriptionTier: true, overrideTier: true } } }, take: 5000 }),
    prisma.importJob.count({ where: { createdAt: { gte: weekStart(new Date()) }, status: { not: "WACHTLIJST" }, company: { subscriptionTier: "GRATIS", overrideTier: null, isTest: false } } }),
    laadFunnel(),
  ]);
  const max = instelling?.maxGratisConceptenPerWeek ?? 10;
  const conv = conversie(opgeleverd.map((o) => ({ isPro: effectiveTier(o.company) === "PRO" })));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-bold text-foreground">Instellingen en cijfers</h1>

      <section aria-labelledby="i-cijfers" className="flex flex-col gap-3">
        <h2 id="i-cijfers" className="text-lg font-bold text-foreground">Cijfers</h2>
        <dl className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          <div className="rounded-xl border border-border bg-card p-4"><dt className="text-sm text-muted-foreground">Concepten gemaakt</dt><dd className="text-2xl font-bold text-foreground">{concepten}</dd></div>
          <div className="rounded-xl border border-border bg-card p-4"><dt className="text-sm text-muted-foreground">Gemiddelde reviewtijd per concept</dt><dd className="text-2xl font-bold text-foreground">{formatDuur(gemiddeldeReviewSeconden(sessies))}</dd></div>
          <div className="rounded-xl border border-border bg-card p-4"><dt className="text-sm text-muted-foreground">Conversie preview → Pro</dt><dd className="text-2xl font-bold text-foreground">{conv.percentage === null ? "–" : `${conv.percentage}%`}</dd><dd className="text-xs text-muted-foreground">{conv.pro} van {conv.aantal} opgeleverd</dd></div>
          <div className="rounded-xl border border-border bg-card p-4"><dt className="text-sm text-muted-foreground">Gratis concepten deze week</dt><dd className="text-2xl font-bold text-foreground">{dezeWeek} / {max}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="i-funnel" className="flex flex-col gap-3">
        <h2 id="i-funnel" className="text-lg font-bold text-foreground">Onboarding-funnel</h2>
        <p className="text-sm text-muted-foreground">Nieuwe gebruikers sinds de zachte onboarding.</p>
        <dl className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
          {([["Account", funnel.account], ["Eerste rekentool", funnel.rekentool], ["Eerste onderdeel", funnel.onderdeel], ["Live", funnel.live]] as const).map(([naam, aantal]) => (
            <div key={naam} className="rounded-xl border border-border bg-card p-4">
              <dt className="text-sm text-muted-foreground">{naam}</dt>
              <dd className="text-2xl font-bold text-foreground">{aantal}</dd>
              <dd className="text-xs text-muted-foreground">{funnel.account > 0 ? `${Math.round((aantal / funnel.account) * 100)}% van de accounts` : "–"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="i-week" className="flex max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="i-week" className="text-lg font-bold text-foreground">Weekmaximum gratis concepten</h2>
        <p className="text-sm text-muted-foreground">Daarboven komt een nieuwe aanvraag van een gratis account op de wachtlijst. Betaalde accounts tellen niet mee.</p>
        {sp.opgeslagen && <p role="status" className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">Opgeslagen.</p>}
        {sp.fout && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">Vul een geheel getal van 0 tot 1000 in.</p>}
        <form action={slaAdminInstellingAction} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
            Maximaal per week
            <Input name="maxGratisConceptenPerWeek" type="number" inputMode="numeric" min={0} max={1000} defaultValue={max} className="w-40" required />
          </label>
          <Button type="submit" className="h-11">Opslaan</Button>
        </form>
      </section>
    </div>
  );
}
