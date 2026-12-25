"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/app/lib/admin";
import { logAdminActie } from "@/app/lib/admin-log";
import { prismaBasis } from "@/app/lib/prisma";

const SLEUTEL = /^[a-z0-9][a-z0-9-]{1,63}$/;
const BEREIKEN = ["UIT", "TEST", "ADMIN", "IEDEREEN"] as const;

// Elke actie begint met requireAdmin(): niet-beheerders krijgen een 404, ook bij een rechtstreekse aanroep.
export async function zetFlagBereikAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const sleutel = String(formData.get("sleutel") ?? "");
  const bereik = BEREIKEN.find((b) => b === formData.get("bereik"));
  if (!SLEUTEL.test(sleutel) || !bereik) redirect("/admin/functies");
  const oud = await prismaBasis.featureFlag.findUnique({ where: { sleutel } });
  if (!oud) redirect("/admin/functies");
  await prismaBasis.featureFlag.update({ where: { sleutel }, data: { bereik } });
  await logAdminActie(admin, { model: "FeatureFlag", actie: "update", recordId: sleutel, oud: { bereik: oud.bereik }, nieuw: { bereik } });
  revalidatePath("/admin/functies");
  redirect("/admin/functies?opgeslagen=1");
}

export async function maakFlagAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const sleutel = String(formData.get("sleutel") ?? "").trim().toLowerCase();
  const omschrijving = String(formData.get("omschrijving") ?? "").trim().slice(0, 300);
  if (!SLEUTEL.test(sleutel) || omschrijving.length < 3) redirect("/admin/functies?fout=1");
  if (await prismaBasis.featureFlag.findUnique({ where: { sleutel } })) redirect("/admin/functies?fout=bestaat");
  await prismaBasis.featureFlag.create({ data: { sleutel, omschrijving, bereik: "TEST" } });
  await logAdminActie(admin, { model: "FeatureFlag", actie: "create", recordId: sleutel, nieuw: { omschrijving, bereik: "TEST" } });
  revalidatePath("/admin/functies");
  redirect("/admin/functies?opgeslagen=1");
}
