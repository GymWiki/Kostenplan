import { Badge } from "@/app/components/shadcn/badge";
import { OFFERTE_STATUS_LABELS, weergaveOfferteStatus } from "@/app/lib/offertes";
import { leadOfferteStatus } from "@/app/lib/offerte/lead-status";
import { FASE_LABEL, type LeadFase } from "@/app/lib/lead-fase";
import type { OfferteStatus, OfferteV2Status } from "@/app/generated/prisma/client";

const VARIANT: Record<string, "default" | "success" | "warning" | "outline" | "secondary"> = {
  concept: "secondary",
  verstuurd: "default",
  bekeken: "default",
  geaccepteerd: "success",
  afgewezen: "warning",
  verlopen: "outline",
  ingetrokken: "outline",
};

// Label van de offertestatus bij een aanvraag, voor nieuwe (v2: ook "Bekeken") en oude offertes.
// Na het akkoord zegt de lead zelf waar hij is (Ingepland, Opgeleverd, Gefactureerd, Betaald): "Geaccepteerd" blijft niet staan.
const NA_AKKOORD: LeadFase[] = ["ingepland", "opgeleverd", "gefactureerd", "betaald"];

export function OfferteStatusBadge({ offerte, fase }: { offerte: { status: OfferteStatus; geldigTot: Date; v2Status?: OfferteV2Status }; fase?: LeadFase }) {
  if (fase && NA_AKKOORD.includes(fase)) return <Badge variant="success">{FASE_LABEL[fase]}</Badge>;
  if (offerte.v2Status) {
    const s = leadOfferteStatus({ offerte });
    return <Badge variant={VARIANT[s.sleutel] ?? "secondary"}>{s.label}</Badge>;
  }
  const status = weergaveOfferteStatus(offerte);
  return <Badge variant={VARIANT[status.toLowerCase()] ?? "secondary"}>{OFFERTE_STATUS_LABELS[status]}</Badge>;
}
