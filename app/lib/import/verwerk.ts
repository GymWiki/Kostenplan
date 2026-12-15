import "server-only";

import { prisma } from "@/app/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { AiFout, kiesMapper, valideerAiUitvoer, type AiGebruik, type AiMapper } from "./ai";
import type { AiUitvoerType } from "./ai-schema";
import { leesBestand } from "./bestand";
import { bouwConcept, heeftBlokkerend } from "./concept";
import { haalBestand } from "./opslag";
import { bouwInvoer, RIJEN_PER_AANROEP } from "./prompt";
import { Vragenlijst } from "./vragenlijst";

// De hele verwerking van een inrichtingsaanvraag: bestand lezen (code), in delen naar het taalmodel, de uitkomst nalopen (code) en er
// een concept van maken. Alles wat misgaat komt als melding bij beheer te staan; de hovenier ziet alleen de status.
// Een vergrendeling (verwerkingStartOp) voorkomt dat dezelfde aanvraag twee keer tegelijk wordt verwerkt.
const VERGRENDELING_MS = 10 * 60 * 1000;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;

// Delen van het bestand komen los terug; onderdelen met dezelfde naam worden weer samengevoegd.
export function voegSamen(delen: AiUitvoerType[]): AiUitvoerType {
  const uit: AiUitvoerType = { onderdelen: [], overgeslagen: [] };
  const sleutel = new Map<string, AiUitvoerType["onderdelen"][number]>();
  for (const d of delen) {
    uit.overgeslagen.push(...d.overgeslagen);
    for (const o of d.onderdelen) {
      const k = `${o.template}|${norm(o.naam)}`;
      const bestaand = sleutel.get(k);
      if (!bestaand) {
        const kopie = { ...o, materialen: [...o.materialen], extras: [...o.extras] };
        sleutel.set(k, kopie);
        uit.onderdelen.push(kopie);
      } else {
        bestaand.materialen.push(...o.materialen);
        bestaand.extras.push(...o.extras);
        if (!bestaand.werktempoTekst && o.werktempoTekst) {
          bestaand.werktempoTekst = o.werktempoTekst;
          bestaand.werktempoPer = o.werktempoPer;
        }
        if (!bestaand.eenheidTekst) bestaand.eenheidTekst = o.eenheidTekst;
        bestaand.zekerheid = Math.min(bestaand.zekerheid, o.zekerheid);
      }
    }
  }
  return uit;
}

export type VerwerkUitkomst = "klaar" | "al-bezig" | "niet-ingesteld" | "mislukt" | "bestaat-niet";

export async function verwerkImport(jobId: string, mapper: AiMapper | null = kiesMapper(), nu = new Date()): Promise<VerwerkUitkomst> {
  const vergrendeld = await prisma.importJob.updateMany({
    where: { id: jobId, status: "ONTVANGEN", OR: [{ verwerkingStartOp: null }, { verwerkingStartOp: { lt: new Date(nu.getTime() - VERGRENDELING_MS) } }] },
    data: { verwerkingStartOp: nu },
  });
  if (vergrendeld.count === 0) return (await prisma.importJob.findUnique({ where: { id: jobId }, select: { id: true } })) ? "al-bezig" : "bestaat-niet";

  const stop = async (fout: string, uitkomst: VerwerkUitkomst) => {
    await prisma.importJob.update({ where: { id: jobId }, data: { verwerkingStartOp: null, fouten: json([{ tijd: new Date().toISOString(), tekst: fout }]) } });
    return uitkomst;
  };

  try {
    const job = await prisma.importJob.findUnique({ where: { id: jobId }, include: { company: { select: { naam: true, urenPerDag: true, urenPerDagdeel: true } } } });
    if (!job) return "bestaat-niet";
    if (!mapper) return stop("De verwerking is niet ingesteld (sleutel ontbreekt). Het bestand is bewaard.", "niet-ingesteld");
    if (!job.bestandPad) return stop("Geen bestand bij deze aanvraag.", "mislukt");
    const vragen = Vragenlijst.safeParse(job.vragenlijst);
    if (!vragen.success) return stop("De vragenlijst is onvolledig.", "mislukt");

    const data = await haalBestand(job.bestandPad);
    if (!data) return stop("Het bestand is niet terug te vinden in de opslag.", "mislukt");
    const gelezen = await leesBestand(data);
    if (!gelezen.ok) return stop(`Het bestand kon niet worden gelezen (${gelezen.fout}).`, "mislukt");
    const { ruw } = gelezen;

    const delen: AiUitvoerType[] = [];
    const totaal: AiGebruik = { invoerTokens: 0, uitvoerTokens: 0, cacheLeesTokens: 0, cacheSchrijfTokens: 0 };
    let model = "";
    for (let i = 0; i < ruw.rijen.length; i += RIJEN_PER_AANROEP) {
      const r = await mapper(bouwInvoer(ruw, ruw.rijen.slice(i, i + RIJEN_PER_AANROEP)));
      const geldig = valideerAiUitvoer(r.uitvoer);
      if (!geldig.success) throw new AiFout("ongeldig", "De uitkomst van de verwerking had een onverwachte vorm.");
      delen.push(geldig.data);
      model = r.model;
      for (const k of Object.keys(totaal) as (keyof AiGebruik)[]) totaal[k] += r.gebruik[k];
    }

    const samengevoegd = voegSamen(delen);
    const concept = bouwConcept({ bedrijfsnaam: job.company.naam, ruw, ai: samengevoegd, vragenlijst: vragen.data, urenPerDag: job.company.urenPerDag, urenPerDagdeel: job.company.urenPerDagdeel });

    await prisma.importJob.update({
      where: { id: jobId },
      data: {
        status: "CONCEPT",
        verwerkingStartOp: null,
        verwerktOp: new Date(),
        fouten: Prisma.DbNull,
        parseSamenvatting: json({ type: ruw.type, kolommen: ruw.kolommen, rijen: ruw.rijen.length, afgekapt: ruw.afgekapt, waarschuwingen: ruw.waarschuwingen, delen: delen.length }),
        conceptDraft: concept.draft ? json(concept.draft) : undefined,
        aiMetadata: json({ model, gebruik: totaal, meldingen: concept.meldingen, blokkerend: heeftBlokkerend(concept.meldingen), bronnen: concept.bronnen, overgeslagen: samengevoegd.overgeslagen }),
      },
    });
    return "klaar";
  } catch (e) {
    const tekst = e instanceof AiFout ? `${e.soort}: ${e.message}` : `Onverwachte fout: ${e instanceof Error ? e.message : String(e)}`;
    return stop(tekst, "mislukt");
  }
}
