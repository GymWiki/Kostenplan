import type { SubscriptionTier } from "@/app/generated/prisma/client";

// Een voorbeeld-rekentool (Tool.previewVerlooptOp) is beperkt zolang het bedrijf geen Pro heeft. Met Pro vervalt de beperking meteen:
// er staat dan niets meer in de weg, ook niet als de datum nog niet is bereikt of al voorbij is. De database dwingt dit zelf af
// (trigger kp_blokkeer_preview); dit is de gedeelde uitleg voor de schermen.
export const PREVIEW_DAGEN = 14;
const DAG_MS = 86_400_000;

export type PreviewStatus =
  | { soort: "geen" }
  | { soort: "actief"; dagenOver: number; verlooptOp: Date }
  | { soort: "verlopen"; verlooptOp: Date };

export function previewVerlooptOpVanaf(nu: Date): Date {
  return new Date(nu.getTime() + PREVIEW_DAGEN * DAG_MS);
}

export function previewStatus(verlooptOp: Date | null | undefined, tier: SubscriptionTier, nu: Date = new Date()): PreviewStatus {
  if (!verlooptOp || tier === "PRO") return { soort: "geen" };
  if (verlooptOp.getTime() <= nu.getTime()) return { soort: "verlopen", verlooptOp };
  return { soort: "actief", dagenOver: Math.ceil((verlooptOp.getTime() - nu.getTime()) / DAG_MS), verlooptOp };
}

export const isPreviewBeperkt = (s: PreviewStatus) => s.soort !== "geen";

export function previewTekst(s: PreviewStatus): string {
  if (s.soort === "actief") return s.dagenOver === 1 ? "Voorbeeld · nog 1 dag" : `Voorbeeld · nog ${s.dagenOver} dagen`;
  if (s.soort === "verlopen") return "Voorbeeld · verlopen";
  return "";
}
