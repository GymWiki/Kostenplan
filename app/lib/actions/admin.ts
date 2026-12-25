"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/app/lib/admin";
import { logAdminActie } from "@/app/lib/admin-log";
import { leesAdminSessie, maakAdminSessie, stopAdminSessie } from "@/app/lib/admin-modus";
import { prismaBasis } from "@/app/lib/prisma";
import { verwerkImport } from "@/app/lib/import/verwerk";

// Elke actie hier begint met requireAdmin(): niet-beheerders krijgen een 404, ook bij een rechtstreekse aanroep.

const IDS = /^[A-Za-z0-9_-]{8,64}$/;

// Start "Open in editor namens klant" voor een bedrijf (en optioneel meteen één rekentool).
export async function startAdminModusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const companyId = String(formData.get("companyId") ?? "");
  const toolId = String(formData.get("toolId") ?? "");
  if (!IDS.test(companyId)) redirect("/admin");
  const bedrijf = await prismaBasis.company.findUnique({ where: { id: companyId }, select: { id: true, naam: true } });
  if (!bedrijf) redirect("/admin");
  let doel = "/dashboard/tools";
  if (IDS.test(toolId)) {
    const tool = await prismaBasis.tool.findFirst({ where: { id: toolId, companyId, deletedAt: null }, select: { id: true } });
    if (tool) doel = `/dashboard/tools/${tool.id}`;
  }
  await maakAdminSessie({ id: admin.id, email: admin.email ?? "" }, companyId);
  await logAdminActie(admin, { companyId, model: "AdminSessie", actie: "start-admin-modus", nieuw: { bedrijf: bedrijf.naam } });
  redirect(doel);
}

export async function stopAdminModusAction(): Promise<void> {
  const admin = await requireAdmin();
  const sessie = await leesAdminSessie();
  await stopAdminSessie();
  const test = sessie ? await prismaBasis.company.findUnique({ where: { id: sessie.companyId }, select: { isTest: true } }) : null;
  if (sessie) await logAdminActie(admin, { companyId: sessie.companyId, model: test?.isTest ? "Testomgeving" : "AdminSessie", actie: test?.isTest ? "stop-testomgeving" : "stop-admin-modus" });
  redirect(test?.isTest ? "/admin/testomgeving" : sessie ? `/admin/klanten/${sessie.companyId}` : "/admin");
}

// Het abonnement dat telt (overrideTier) handmatig zetten of weghalen; voorheen alleen via SQL in Supabase Studio.
export async function zetOverrideTierAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const companyId = String(formData.get("companyId") ?? "");
  const waarde = String(formData.get("overrideTier") ?? "");
  if (!IDS.test(companyId)) redirect("/admin");
  const tier = waarde === "GRATIS" || waarde === "PLUS" || waarde === "PRO" ? waarde : null;
  const huidig = await prismaBasis.company.findUnique({ where: { id: companyId }, select: { overrideTier: true } });
  if (!huidig) redirect("/admin");
  await prismaBasis.company.update({ where: { id: companyId }, data: { overrideTier: tier } });
  await logAdminActie(admin, { companyId, model: "Company", actie: "update", recordId: companyId, oud: { overrideTier: huidig.overrideTier }, nieuw: { overrideTier: tier } });
  revalidatePath(`/admin/klanten/${companyId}`);
  redirect(`/admin/klanten/${companyId}?opgeslagen=1`);
}

// Maximaal aantal gratis concepten per week; daarboven wachtlijst.
export async function slaAdminInstellingAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const max = Number(String(formData.get("maxGratisConceptenPerWeek") ?? "").replace(",", "."));
  if (!Number.isInteger(max) || max < 0 || max > 1000) redirect("/admin/instellingen?fout=1");
  const huidig = await prismaBasis.adminInstelling.findUnique({ where: { id: "global" } });
  await prismaBasis.adminInstelling.upsert({ where: { id: "global" }, create: { id: "global", maxGratisConceptenPerWeek: max }, update: { maxGratisConceptenPerWeek: max } });
  await logAdminActie(admin, { model: "AdminInstelling", actie: "upsert", recordId: "global", oud: { maxGratisConceptenPerWeek: huidig?.maxGratisConceptenPerWeek ?? null }, nieuw: { maxGratisConceptenPerWeek: max } });
  revalidatePath("/admin/instellingen");
  redirect("/admin/instellingen?opgeslagen=1");
}

// Een aanvraag die vastliep (of nog niet verwerkt is) opnieuw laten verwerken.
export async function verwerkImportOpnieuwAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const jobId = String(formData.get("jobId") ?? "");
  if (!IDS.test(jobId)) redirect("/admin");
  const job = await prismaBasis.importJob.findUnique({ where: { id: jobId }, select: { companyId: true, status: true } });
  if (!job) redirect("/admin");
  // Een vergrendeling van een eerdere (afgebroken) poging opheffen; de verwerking zelf controleert de status.
  await prismaBasis.importJob.updateMany({ where: { id: jobId, status: "ONTVANGEN" }, data: { verwerkingStartOp: null } });
  const uitkomst = await verwerkImport(jobId);
  await logAdminActie(admin, { companyId: job.companyId, model: "ImportJob", actie: "verwerk-opnieuw", recordId: jobId, nieuw: { uitkomst } });
  revalidatePath(`/admin/klanten/${job.companyId}`);
  redirect(`/admin/klanten/${job.companyId}?opgeslagen=1`);
}
