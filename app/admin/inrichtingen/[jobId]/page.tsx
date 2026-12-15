import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { draftSchema } from "@/app/lib/draft";
import { INTERNE_STATUS_LABEL } from "@/app/lib/admin-status";
import { Badge } from "@/app/components/shadcn/badge";
import type { Melding, OnderdeelBron } from "@/app/lib/import/concept";
import { ReviewEditor } from "./review-editor";

const ID = /^[A-Za-z0-9_-]{8,64}$/;
export const metadata = { title: "Review" };

export default async function ReviewPagina({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  if (!ID.test(jobId)) notFound();
  const job = await prisma.importJob.findUnique({
    where: { id: jobId },
    include: { company: { select: { id: true, naam: true, subscriptionTier: true, overrideTier: true } }, vragen: { orderBy: { gesteldOp: "asc" } } },
  });
  if (!job) notFound();
  const concept = draftSchema.safeParse(job.conceptDraft);
  const meta = (job.aiMetadata ?? {}) as { meldingen?: Melding[]; bronnen?: OnderdeelBron[]; overgeslagen?: { bronRij: number; reden: string }[] };
  const fouten = (job.fouten as { tijd: string; tekst: string }[] | null) ?? [];
  const bewerkbaar = job.status === "CONCEPT" || job.status === "IN_REVIEW";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/admin/klanten/${job.company.id}`} className="text-sm font-medium underline">← {job.company.naam}</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-foreground">Review inrichting</h1>
          <Badge variant="outline">{INTERNE_STATUS_LABEL[job.status]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{job.bestandNaam} · {job.createdAt.toLocaleString("nl-NL")}</p>
      </div>
      {fouten.map((f, i) => <p key={i} role="alert" className="text-sm text-destructive">{f.tekst}</p>)}
      {!concept.success || !job.conceptDraft ? (
        <p className="rounded-lg border border-border bg-card p-4 text-sm text-foreground">Er is nog geen concept. Laat de aanvraag eerst verwerken (bij de klant: Verwerk nu).</p>
      ) : (
        <ReviewEditor
          jobId={job.id}
          bewerkbaar={bewerkbaar}
          draft={concept.data}
          bronnen={meta.bronnen ?? []}
          meldingen={meta.meldingen ?? []}
          overgeslagen={meta.overgeslagen ?? []}
          goedgekeurd={Array.isArray(job.goedgekeurd) ? (job.goedgekeurd as string[]) : []}
          werkgebiedTekst={(job.vragenlijst as { werkgebied?: string } | null)?.werkgebied ?? ""}
          vragen={job.vragen.map((v) => ({ id: v.id, vraag: v.vraag, antwoord: v.antwoord }))}
          pro={(job.company.overrideTier ?? job.company.subscriptionTier) === "PRO"}
        />
      )}
    </div>
  );
}
