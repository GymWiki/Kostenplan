"use server";

import { teVeelVerzoekenDb } from "@/app/lib/rate-limit-db";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActiveCompany } from "@/app/lib/dal";
import { prisma } from "@/app/lib/prisma";
import { effectiveTier } from "@/app/lib/subscription";
import { MAX_BYTES, bestandType, leesBestand } from "@/app/lib/import/bestand";
import { leesVragenlijst, type VragenlijstFouten } from "@/app/lib/import/vragenlijst";
import { bewaarBestand, opslagGeconfigureerd } from "@/app/lib/import/opslag";
import { verwerkImport } from "@/app/lib/import/verwerk";
import { aantalOpenAanvragen, heeftAanvraagVoorGebruiker } from "@/app/lib/import-hovenier";
import { wachtlijstNodig, weekStart } from "@/app/lib/admin-stats";
import { stuurInrichtMail } from "@/app/lib/mail/inrichten-mail";

export type InrichtFormState = { fouten?: VragenlijstFouten & { bestand?: string; kvk?: string; website?: string }; error?: string } | null;

const FOUT_BESTAND = {
  "te-groot": "Je bestand is groter dan 5 MB. Maak het kleiner en probeer het opnieuw.",
  leeg: "We konden geen onderdelen of prijzen in je bestand vinden. Controleer of er een kopregel en minstens één rij met een prijs in staat.",
  type: "Upload een Excel-bestand (.xlsx) of een CSV-bestand.",
  onleesbaar: "We konden je bestand niet lezen. Controleer of het een Excel- of CSV-bestand is.",
} as const;

const MAX_PER_DAG_PRO = 3;

// De hovenier stuurt zijn prijslijst in. Alles wordt hier server-side afgedwongen: het type op inhoud, de grootte, het filter voor
// accounts zonder Pro, het ene gratis concept per account en het weekmaximum. De verwerking gebeurt daarna op de achtergrond.
export async function startInrichtingAction(_vorige: InrichtFormState, formData: FormData): Promise<InrichtFormState> {
  const { company, user, adminModus } = await requireActiveCompany();
  if (adminModus) return { error: "Dit kan niet in de beheerdersmodus." };
  const pro = effectiveTier(company) === "PRO";
  // De inrichting gebruikt een taalmodel (kosten): per bedrijf maximaal 5 aanvragen per uur.
  if (await teVeelVerzoekenDb("inrichten", company.id, 5, 60 * 60_000)) return { error: "Je hebt net al een aantal aanvragen gedaan. Probeer het over een uur opnieuw." };

  const bestand = formData.get("bestand");
  if (!bestand || typeof bestand === "string" || typeof (bestand as File).arrayBuffer !== "function" || (bestand as File).size === 0) return { fouten: { bestand: "Kies een bestand." } };
  const file = bestand as File;
  if (file.size > MAX_BYTES) return { fouten: { bestand: FOUT_BESTAND["te-groot"] } };

  const vragen = leesVragenlijst(formData);
  const fouten: NonNullable<InrichtFormState>["fouten"] = vragen.ok ? {} : { ...vragen.fouten };

  // Zonder Pro: een KvK-nummer of een website is verplicht (minstens één).
  const kvk = String(formData.get("kvkNummer") ?? "").replace(/\s+/g, "");
  const websiteRuw = String(formData.get("websiteUrl") ?? "").trim();
  let websiteUrl: string | null = null;
  let kvkNummer: string | null = null;
  if (!pro) {
    if (kvk !== "" && !/^\d{8}$/.test(kvk)) fouten.kvk = "Een KvK-nummer heeft 8 cijfers.";
    else if (kvk !== "") kvkNummer = kvk;
    if (websiteRuw !== "") {
      const kandidaat = /^https?:\/\//i.test(websiteRuw) ? websiteRuw : `https://${websiteRuw}`;
      try {
        const u = new URL(kandidaat);
        if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) throw new Error("host");
        websiteUrl = u.toString().slice(0, 200);
      } catch {
        fouten.website = "Vul een geldig webadres in, bijvoorbeeld www.jouwbedrijf.nl.";
      }
    }
    if (!kvkNummer && !websiteUrl && !fouten.kvk && !fouten.website) fouten.kvk = "Vul je KvK-nummer of de website van je bedrijf in.";
  }

  const buf = new Uint8Array(await file.arrayBuffer());
  const type = bestandType(buf);
  if (!type) fouten.bestand = FOUT_BESTAND.type;
  else {
    const gelezen = await leesBestand(buf);
    if (!gelezen.ok) fouten.bestand = FOUT_BESTAND[gelezen.fout];
  }
  if (Object.keys(fouten).length > 0 || !vragen.ok || !type) return { fouten };

  // Grenzen per account.
  if (!pro && (await heeftAanvraagVoorGebruiker(user.id))) return { error: "Je hebt al een aanvraag gedaan. Ons team werkt eraan; bekijk de voortgang hieronder." };
  if (pro && (await aantalOpenAanvragen(company.id)) >= MAX_PER_DAG_PRO) return { error: "Je hebt al een paar aanvragen lopen. Wacht tot die klaar zijn en probeer het dan opnieuw." };

  // Weekmaximum voor accounts zonder Pro: daarboven komt de aanvraag op de wachtlijst.
  let status: "ONTVANGEN" | "WACHTLIJST" = "ONTVANGEN";
  if (!pro) {
    const instelling = await prisma.adminInstelling.findUnique({ where: { id: "global" } });
    const max = instelling?.maxGratisConceptenPerWeek ?? 10;
    const dezeWeek = await prisma.importJob.count({ where: { createdAt: { gte: weekStart(new Date()) }, status: { not: "WACHTLIJST" }, company: { subscriptionTier: "GRATIS", overrideTier: null, isTest: false } } });
    if (wachtlijstNodig(dezeWeek, max)) status = "WACHTLIJST";
  }

  if (!opslagGeconfigureerd()) {
    console.error("[inrichting] opslag is niet ingesteld (SUPABASE_SERVICE_ROLE_KEY ontbreekt)");
    return { error: "Uploaden is nu even niet mogelijk. Probeer het later opnieuw." };
  }
  const pad = `${company.id}/${randomUUID()}.${type}`;
  const bewaard = await bewaarBestand(pad, buf, type === "xlsx" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "text/csv");
  if (!bewaard) return { error: "Uploaden is niet gelukt. Probeer het opnieuw." };

  const job = await prisma.importJob.create({
    data: {
      companyId: company.id,
      status,
      bestandPad: pad,
      bestandNaam: file.name.replace(/[\u0000-\u001f\u007f<>]/g, "").slice(0, 120),
      bestandGrootte: file.size,
      bestandType: type,
      vragenlijst: vragen.waarde,
      kvkNummer,
      websiteUrl,
    },
  });
  if (status === "ONTVANGEN") after(() => verwerkImport(job.id).then(() => undefined, (e) => console.error("[inrichting] verwerking", e)));
  after(() => stuurInrichtMail("ontvangen", user.email, company.naam));
  revalidatePath("/dashboard/inrichten");
  redirect("/dashboard/inrichten");
}

// Het antwoord van de hovenier op een vraag van ons team. Alleen een vraag van de eigen aanvraag, en maar één keer.
export async function beantwoordVraagAction(vraagId: string, antwoord: string): Promise<{ ok: true } | { ok: false; fout: string }> {
  const { company, adminModus } = await requireActiveCompany();
  if (adminModus) return { ok: false, fout: "Dit kan niet in de beheerdersmodus." };
  const tekst = antwoord.replace(/[\u0000-\u001f\u007f<>]/g, " ").trim().slice(0, 1000);
  if (tekst.length < 1) return { ok: false, fout: "Schrijf eerst je antwoord." };
  const r = await prisma.importVraag.updateMany({ where: { id: vraagId, antwoord: null, importJob: { companyId: company.id } }, data: { antwoord: tekst, beantwoordOp: new Date() } });
  if (r.count === 0) return { ok: false, fout: "Deze vraag is al beantwoord of bestaat niet meer." };
  revalidatePath("/dashboard/inrichten");
  return { ok: true };
}
