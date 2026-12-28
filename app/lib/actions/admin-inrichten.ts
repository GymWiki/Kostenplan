"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/app/lib/admin";
import { logAdminActie } from "@/app/lib/admin-log";
import { prismaBasis } from "@/app/lib/prisma";
import { draftSchema } from "@/app/lib/draft";
import { maakToolUitConcept } from "@/app/lib/import/oplever";
import { stuurInrichtMail } from "@/app/lib/mail/inrichten-mail";

// Het reviewscherm voor beheer. Elke actie begint met requireAdmin(): niet-beheerders krijgen een 404, ook bij een rechtstreekse aanroep.
const ID = /^[A-Za-z0-9_-]{8,64}$/;
export type ActieUitkomst = { ok: true; melding?: string } | { ok: false; fout: string };

// Begin van de review: de tijd loopt vanaf hier, tot de laatste hartslag of het sluiten. De aanvraag staat dan In review.
export async function startReviewAction(jobId: string): Promise<{ ok: true; sessieId: string } | { ok: false }> {
  const admin = await requireAdmin();
  if (!ID.test(jobId)) return { ok: false };
  const job = await prismaBasis.importJob.findUnique({ where: { id: jobId }, select: { status: true } });
  if (!job) return { ok: false };
  if (job.status === "CONCEPT") await prismaBasis.importJob.update({ where: { id: jobId }, data: { status: "IN_REVIEW" } });
  const s = await prismaBasis.reviewSessie.create({ data: { importJobId: jobId, adminUserId: admin.id } });
  await prismaBasis.reviewSessie.update({ where: { id: s.id }, data: { eindOp: s.startOp } });
  return { ok: true, sessieId: s.id };
}

// Elke halve minuut: zo blijft de gemeten tijd kloppen, ook als het tabblad plotseling sluit.
export async function hartslagReviewAction(sessieId: string): Promise<void> {
  const admin = await requireAdmin();
  if (!ID.test(sessieId)) return;
  await prismaBasis.reviewSessie.updateMany({ where: { id: sessieId, adminUserId: admin.id }, data: { eindOp: new Date() } });
}

export async function slaConceptOpAction(jobId: string, concept: unknown, goedgekeurd: string[]): Promise<ActieUitkomst> {
  const admin = await requireAdmin();
  if (!ID.test(jobId)) return { ok: false, fout: "Onbekende aanvraag." };
  const geldig = draftSchema.safeParse(concept);
  if (!geldig.success) return { ok: false, fout: "Het concept bevat een waarde die niet klopt (bijv. een bedrag met letters)." };
  const job = await prismaBasis.importJob.findUnique({ where: { id: jobId }, select: { companyId: true, status: true } });
  if (!job || (job.status !== "CONCEPT" && job.status !== "IN_REVIEW")) return { ok: false, fout: "Deze aanvraag kan niet meer worden aangepast." };
  const ids = new Set(geldig.data.calculator.werkzaamheden.map((w) => w.id));
  await prismaBasis.importJob.update({ where: { id: jobId }, data: { conceptDraft: JSON.parse(JSON.stringify(geldig.data)), goedgekeurd: goedgekeurd.filter((g) => ids.has(g)) } });
  await logAdminActie(admin, { companyId: job.companyId, model: "ImportJob", actie: "review-opslaan", recordId: jobId });
  revalidatePath(`/admin/inrichtingen/${jobId}`);
  return { ok: true, melding: "Opgeslagen." };
}

// Een neutrale vraag namens ons team, bijvoorbeeld bij een ontbrekende prijs. De aanvraag blijft In behandeling.
export async function stelVraagAction(jobId: string, tekst: string): Promise<ActieUitkomst> {
  const admin = await requireAdmin();
  const vraag = tekst.replace(/[\u0000-\u001f\u007f<>]/g, " ").trim().slice(0, 600);
  if (!ID.test(jobId) || vraag.length < 5) return { ok: false, fout: "Schrijf een vraag van minstens een paar woorden." };
  const job = await prismaBasis.importJob.findUnique({ where: { id: jobId }, include: { company: { select: { naam: true, creator: { select: { email: true } } } } } });
  if (!job) return { ok: false, fout: "Onbekende aanvraag." };
  await prismaBasis.importVraag.create({ data: { importJobId: jobId, vraag, gesteldDoor: admin.id } });
  await logAdminActie(admin, { companyId: job.companyId, model: "ImportVraag", actie: "create", recordId: jobId, nieuw: { vraag } });
  await stuurInrichtMail("vraag", job.company.creator.email, job.company.naam);
  revalidatePath(`/admin/inrichtingen/${jobId}`);
  return { ok: true, melding: "De vraag is verstuurd naar de hovenier." };
}

// Op Klaar zetten: gratis account → voorbeeld van 14 dagen, Pro → volledig vrijgegeven. De hovenier krijgt bericht.
export async function zetOpKlaarAction(jobId: string): Promise<ActieUitkomst> {
  const admin = await requireAdmin();
  if (!ID.test(jobId)) return { ok: false, fout: "Onbekende aanvraag." };
  const job = await prismaBasis.importJob.findUnique({ where: { id: jobId }, include: { company: { select: { naam: true, creator: { select: { email: true } } } } } });
  if (!job) return { ok: false, fout: "Onbekende aanvraag." };
  const r = await maakToolUitConcept(jobId);
  if (!r.ok) return { ok: false, fout: r.fout };
  await logAdminActie(admin, { companyId: job.companyId, model: "ImportJob", actie: "op-klaar-gezet", recordId: jobId, nieuw: { toolId: r.toolId, voorbeeld: r.voorbeeld } });
  await stuurInrichtMail("klaar", job.company.creator.email, job.company.naam);
  revalidatePath("/admin");
  redirect(`/admin/klanten/${job.companyId}?opgeslagen=1`);
}
