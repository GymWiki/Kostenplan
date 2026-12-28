import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { effectiveTier, PLAN_LABELS } from "@/app/lib/subscription";
import { INTERNE_STATUS_LABEL } from "@/app/lib/admin-status";
import { startAdminModusAction, verwerkImportOpnieuwAction, zetOverrideTierAction } from "@/app/lib/actions/admin";
import { Badge } from "@/app/components/shadcn/badge";
import { Button } from "@/app/components/shadcn/button";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/app/components/shadcn/table";

const ID = /^[A-Za-z0-9_-]{8,64}$/;

export default async function AdminKlant({ params, searchParams }: { params: Promise<{ companyId: string }>; searchParams: Promise<{ opgeslagen?: string }> }) {
  const { companyId } = await params;
  const { opgeslagen } = await searchParams;
  if (!ID.test(companyId)) notFound();
  const bedrijf = await prisma.company.findUnique({
    where: { id: companyId },
    include: {
      creator: { select: { email: true } },
      members: { include: { user: { select: { email: true } } } },
      tools: { where: { deletedAt: null }, orderBy: { order: "asc" }, include: { _count: { select: { products: true, leads: true } } } },
      importJobs: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!bedrijf) notFound();
  const logboek = await prisma.adminAuditLog.findMany({ where: { companyId }, orderBy: { createdAt: "desc" }, take: 50 });
  const geldig = effectiveTier(bedrijf);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin" className="text-sm font-medium underline">← Alle klanten</Link>
        <h1 className="mt-2 text-2xl font-bold text-foreground">{bedrijf.naam}</h1>
        <p className="text-sm text-muted-foreground">{bedrijf.slug} · {bedrijf.creator.email} · sinds {bedrijf.createdAt.toLocaleDateString("nl-NL")}</p>
        {opgeslagen && <p role="status" className="mt-2 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">Opgeslagen.</p>}
      </div>

      <section aria-labelledby="k-abonnement" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="k-abonnement" className="text-lg font-bold text-foreground">Abonnement</h2>
        <p className="text-sm text-foreground">
          Geldend: <Badge variant={geldig === "PRO" ? "success" : "secondary"}>{PLAN_LABELS[geldig]}</Badge>
          <span className="ml-2 text-muted-foreground">Betaald: {PLAN_LABELS[bedrijf.subscriptionTier]}{bedrijf.overrideTier ? ` · handmatig: ${PLAN_LABELS[bedrijf.overrideTier]}` : ""}</span>
        </p>
        <form action={zetOverrideTierAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="companyId" value={bedrijf.id} />
          <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
            Handmatig abonnement
            <NativeSelect name="overrideTier" defaultValue={bedrijf.overrideTier ?? ""}>
              <option value="">Geen (het betaalde abonnement geldt)</option>
              <option value="GRATIS">Gratis</option>
              <option value="PLUS">Plus</option>
              <option value="PRO">Pro</option>
            </NativeSelect>
          </label>
          <Button type="submit" variant="outline" className="h-11">Opslaan</Button>
        </form>
      </section>

      <section aria-labelledby="k-tools" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="k-tools" className="text-lg font-bold text-foreground">Rekentools</h2>
          <form action={startAdminModusAction}>
            <input type="hidden" name="companyId" value={bedrijf.id} />
            <Button type="submit" className="h-11">Open in editor namens klant</Button>
          </form>
        </div>
        <div className="overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader><TableRow><TableHead>Naam</TableHead><TableHead>Status</TableHead><TableHead>Onderdelen</TableHead><TableHead>Aanvragen</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {bedrijf.tools.length === 0 && <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">Nog geen rekentools.</TableCell></TableRow>}
              {bedrijf.tools.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-semibold">{t.naam}</TableCell>
                  <TableCell><Badge variant={t.status === "GEPUBLICEERD" ? "success" : "secondary"}>{t.status === "GEPUBLICEERD" ? "Live" : t.status === "GEPAUZEERD" ? "Gepauzeerd" : "Concept"}</Badge></TableCell>
                  <TableCell>{t._count.products}</TableCell>
                  <TableCell>{t._count.leads}</TableCell>
                  <TableCell className="text-right">
                    <form action={startAdminModusAction}>
                      <input type="hidden" name="companyId" value={bedrijf.id} />
                      <input type="hidden" name="toolId" value={t.id} />
                      <Button type="submit" variant="outline" size="sm">Open editor</Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section aria-labelledby="k-leden" className="flex flex-col gap-2">
        <h2 id="k-leden" className="text-lg font-bold text-foreground">Gebruikers</h2>
        <ul className="text-sm text-foreground">{bedrijf.members.map((m) => <li key={m.id}>{m.user.email} <span className="text-muted-foreground">({m.rol})</span></li>)}</ul>
      </section>

      {bedrijf.importJobs.length > 0 && (
        <section aria-labelledby="k-jobs" className="flex flex-col gap-2">
          <h2 id="k-jobs" className="text-lg font-bold text-foreground">Inrichtingsaanvragen</h2>
          <ul className="flex flex-col gap-3 text-sm text-foreground">
            {bedrijf.importJobs.map((j) => {
              const meta = j.aiMetadata as { meldingen?: { ernst: string }[]; blokkerend?: boolean; model?: string } | null;
              const fouten = (j.fouten as { tijd: string; tekst: string }[] | null) ?? [];
              const aantalMeldingen = meta?.meldingen?.length ?? 0;
              return (
                <li key={j.id} className="rounded-lg border border-border p-3" data-import-job={j.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{INTERNE_STATUS_LABEL[j.status]}</Badge>
                    <span className="text-muted-foreground">{j.createdAt.toLocaleString("nl-NL")}</span>
                    {j.bestandNaam && <span>· {j.bestandNaam} ({j.bestandType}, {j.bestandGrootte ? Math.round(j.bestandGrootte / 1024) : 0} kB)</span>}
                  </div>
                  {(j.kvkNummer || j.websiteUrl) && <p className="text-muted-foreground">KvK: {j.kvkNummer ?? "–"} · Website: {j.websiteUrl ?? "–"}</p>}
                  {j.conceptDraft && <p className="text-muted-foreground">Concept gemaakt · {aantalMeldingen} meldingen{meta?.blokkerend ? " (met blokkades)" : ""}{meta?.model ? ` · ${meta.model}` : ""}</p>}
                  {fouten.map((f, i) => <p key={i} role="alert" className="text-destructive">{f.tekst}</p>)}
                  {j.conceptDraft && <Link href={`/admin/inrichtingen/${j.id}`} className="mt-2 inline-block text-sm font-semibold underline">Open review</Link>}
                  {j.status === "ONTVANGEN" && (
                    <form action={verwerkImportOpnieuwAction} className="mt-2">
                      <input type="hidden" name="jobId" value={j.id} />
                      <Button type="submit" variant="outline" size="sm">Verwerk nu</Button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="k-log" className="flex flex-col gap-2">
        <h2 id="k-log" className="text-lg font-bold text-foreground">Wijzigingen door beheer</h2>
        {logboek.length === 0 ? <p className="text-sm text-muted-foreground">Nog niets gewijzigd.</p> : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader><TableRow><TableHead>Wanneer</TableHead><TableHead>Wie</TableHead><TableHead>Wat</TableHead><TableHead>Oud</TableHead><TableHead>Nieuw</TableHead></TableRow></TableHeader>
              <TableBody>
                {logboek.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-xs">{r.createdAt.toLocaleString("nl-NL")}</TableCell>
                    <TableCell className="text-xs">{r.adminEmail}</TableCell>
                    <TableCell className="text-xs">{r.model} · {r.actie}{r.recordId ? ` · ${r.recordId}` : ""}</TableCell>
                    <TableCell className="max-w-[18rem] truncate font-mono text-xs" title={r.oud ? JSON.stringify(r.oud) : ""}>{r.oud ? JSON.stringify(r.oud) : "–"}</TableCell>
                    <TableCell className="max-w-[18rem] truncate font-mono text-xs" title={r.nieuw ? JSON.stringify(r.nieuw) : ""}>{r.nieuw ? JSON.stringify(r.nieuw) : "–"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
